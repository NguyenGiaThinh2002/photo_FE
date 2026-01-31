/**
 * AI Service
 * Xử lý AI generation API calls
 */

import api from './api';
import {
    ChatRequest,
    ChatResponse,
    ChatSession,
    ImageRequest,
    ImageResponse,
    GeneratedImage,
    VideoRequest,
    VideoResponse,
    GeneratedVideo,
    ApiResponse,
    SessionsResponse,
} from '@/types';

// Helper: Typing effect - hiển thị từng chữ một
const typeText = async (
    text: string,
    onChar: (char: string) => void,
    speed: number = 10 // ms per character
): Promise<void> => {
    for (const char of text) {
        onChar(char);
        await new Promise(resolve => setTimeout(resolve, speed));
    }
};

export const aiService = {
    // ==================== CHAT ====================

    /**
     * Lấy thông tin quota chat
     */
    async getChatQuota(): Promise<{
        chatQuota: {
            hasQuota: boolean;
            used: number;
            limit: number;
            remaining: number;
            isUnlimited: boolean;
        };
    }> {
        const response = await api.get('/ai/chat/quota');
        return response.data;
    },

    /**
     * Gửi tin nhắn chat
     */
    async sendMessage(data: ChatRequest): Promise<ChatResponse> {
        const response = await api.post<ChatResponse>('/ai/chat', data);
        return response.data;
    },

    /**
     * Gửi tin nhắn chat với streaming response (SSE) + typing effect từng chữ
     * @param data - Chat request data
     * @param onChunk - Callback khi nhận được từng chữ (character by character)
     * @param onDone - Callback khi hoàn thành
     * @param onError - Callback khi có lỗi
     * @param typingSpeed - Tốc độ typing (ms per character), mặc định 15ms
     */
    async sendMessageStream(
        data: ChatRequest,
        onChunk: (chunk: string) => void,
        onDone: (result: ChatResponse) => void,
        onError: (error: Error) => void,
        typingSpeed: number = 5, // Nhanh hơn: 5ms per character
        abortSignal?: AbortSignal // Signal để dừng stream
    ): Promise<void> {
        // Queue để xử lý chunks theo thứ tự
        const chunkQueue: string[] = [];
        let isProcessing = false;
        let streamEnded = false;
        let finalResult: ChatResponse | null = null;
        let aborted = false;

        // Lắng nghe abort signal
        if (abortSignal) {
            abortSignal.addEventListener('abort', () => {
                aborted = true;
                chunkQueue.length = 0; // Clear queue
            });
        }

        // Hàm xử lý queue - typing từng chữ
        const processQueue = async () => {
            if (isProcessing || aborted) return;
            isProcessing = true;

            while (chunkQueue.length > 0 && !aborted) {
                const chunk = chunkQueue.shift()!;
                // Type từng chữ một
                for (const char of chunk) {
                    if (aborted) break;
                    onChunk(char);
                    // Tốc độ typing - nhanh hơn cho spaces và punctuation
                    const delay = /[\s.,!?;:]/.test(char) ? typingSpeed / 2 : typingSpeed;
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }

            isProcessing = false;

            // Nếu stream đã kết thúc và queue rỗng, gọi onDone
            if (!aborted && streamEnded && chunkQueue.length === 0 && finalResult) {
                onDone(finalResult);
            }
        };

        try {
            // Import getSession dynamically to get token from next-auth
            const { getSession } = await import('next-auth/react');
            const session = await getSession();
            const token = session?.accessToken as string | undefined;

            let baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
            // Đảm bảo có /api suffix
            if (!baseURL.endsWith('/api')) {
                baseURL = baseURL.replace(/\/$/, '') + '/api';
            }

            const response = await fetch(`${baseURL}/ai/chat/stream`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                credentials: 'include',
                body: JSON.stringify(data),
                signal: abortSignal, // Truyền signal để có thể cancel fetch
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData?.error?.message || `HTTP error! status: ${response.status}`);
            }

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();

            if (!reader) {
                throw new Error('No response body');
            }

            while (true) {
                if (aborted) {
                    reader.cancel();
                    break;
                }
                const { done, value } = await reader.read();
                if (done) break;

                const text = decoder.decode(value);
                const lines = text.split('\n');

                for (const line of lines) {
                    if (aborted) break;
                    if (line.startsWith('data: ')) {
                        try {
                            const jsonStr = line.slice(6);
                            if (!jsonStr.trim()) continue;

                            const parsed = JSON.parse(jsonStr);

                            if (parsed.type === 'chunk') {
                                // Thêm chunk vào queue và bắt đầu xử lý
                                chunkQueue.push(parsed.content);
                                processQueue();
                            } else if (parsed.type === 'done') {
                                streamEnded = true;
                                finalResult = {
                                    success: true,
                                    message: 'Chat completed successfully',
                                    data: {
                                        response: parsed.response,
                                        sessionId: parsed.sessionId,
                                        session: parsed.session,
                                        isNewSession: parsed.isNewSession,
                                        tokensUsed: parsed.tokensUsed,
                                        cost: parsed.cost,
                                    },
                                    chatQuota: parsed.chatQuota,
                                };
                                // Nếu queue đã xử lý xong, gọi onDone ngay
                                if (!aborted && !isProcessing && chunkQueue.length === 0) {
                                    onDone(finalResult);
                                }
                            } else if (parsed.type === 'error') {
                                onError(new Error(parsed.error?.message || 'Stream error'));
                            }
                        } catch (e) {
                            // Skip invalid JSON
                        }
                    }
                }
            }
        } catch (error) {
            onError(error instanceof Error ? error : new Error('Stream failed'));
        }
    },

    /**
     * Tạo session chat mới
     */
    async createSession(data?: {
        title?: string;
        model?: string;
        systemPrompt?: string;
    }): Promise<ChatSession> {
        const response = await api.post('/ai/chat/session', data || {});
        return response.data.session || response.data;
    },

    /**
     * Lấy danh sách sessions
     */
    async getSessions(params?: {
        page?: number;
        limit?: number;
        status?: string;
    }): Promise<ApiResponse<SessionsResponse>> {
        const response = await api.get<ApiResponse<SessionsResponse>>('/ai/chat/sessions', {
            params,
        });
        return response.data;
    },

    /**
     * Lấy chi tiết session
     */
    async getSession(sessionId: string): Promise<ApiResponse<{ session: ChatSession }>> {
        const response = await api.get(`/ai/chat/session/${sessionId}`);
        return response.data;
    },

    /**
     * Lấy messages của session
     */
    async getSessionMessages(
        sessionId: string,
        params?: { page?: number; limit?: number }
    ): Promise<ApiResponse<{
        messages: Array<{
            role: string;
            content: string;
            timestamp: string;
        }>;
        pagination: {
            page: number;
            limit: number;
            total: number;
        };
    }>> {
        const response = await api.get(`/ai/chat/session/${sessionId}/messages`, {
            params,
        });
        return response.data;
    },

    /**
     * Xóa session
     */
    async deleteSession(sessionId: string): Promise<void> {
        await api.delete(`/ai/chat/session/${sessionId}`);
    },

    /**
     * Lưu cuộc trò chuyện tạm thời
     */
    async saveConversation(data: {
        title?: string;
        model?: string;
        messages: Array<{ role: string; content: string; timestamp?: string }>;
    }): Promise<ChatSession> {
        const response = await api.post('/ai/chat/save', data);
        return response.data.data?.session || response.data.session;
    },

    // ==================== IMAGE ====================

    /**
     * Tạo hình ảnh
     */
    async generateImage(data: ImageRequest): Promise<GeneratedImage> {
        const response = await api.post('/ai/image', data);
        return response.data.image || response.data;
    },

    /**
     * Lấy danh sách images
     */
    async getImages(params?: {
        page?: number;
        limit?: number;
        status?: string;
    }): Promise<ApiResponse<{
        images: GeneratedImage[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
    }>> {
        const response = await api.get('/ai/image', { params });
        return response.data;
    },

    /**
     * Lấy chi tiết image
     */
    async getImage(imageId: string): Promise<ApiResponse<{ image: GeneratedImage }>> {
        const response = await api.get(`/ai/image/${imageId}`);
        return response.data;
    },

    /**
     * Kiểm tra status image
     */
    async checkImageStatus(imageId: string): Promise<ApiResponse<{
        status: string;
        progress?: number;
        resultUrl?: string;
    }>> {
        const response = await api.get(`/ai/image/${imageId}/status`);
        return response.data;
    },

    /**
     * Xóa image
     */
    async deleteImage(imageId: string): Promise<void> {
        await api.delete(`/ai/image/${imageId}`);
    },

    /**
     * Lưu ảnh yêu thích vào history (tự động xóa sau 7 ngày)
     */
    async saveImage(data: {
        prompt: string;
        negativePrompt?: string;
        config?: Record<string, any>;
        resultUrl: string;
        processingTime?: number;
    }): Promise<GeneratedImage> {
        const response = await api.post('/ai/image/save', data);
        return response.data.image || response.data;
    },

    /**
     * Bỏ lưu ảnh (xóa khỏi history)
     */
    async unsaveImage(imageId: string): Promise<void> {
        await api.delete(`/ai/image/${imageId}/unsave`);
    },

    /**
     * Lấy public gallery
     */
    async getImageGallery(params?: {
        page?: number;
        limit?: number;
    }): Promise<ApiResponse<{
        images: GeneratedImage[];
        pagination: { page: number; limit: number; total: number };
    }>> {
        const response = await api.get('/ai/image/gallery', { params });
        return response.data;
    },

    // ==================== VIDEO ====================

    /**
     * Tạo video
     */
    async generateVideo(data: VideoRequest): Promise<GeneratedVideo> {
        const response = await api.post('/ai/video', data);
        return response.data.video || response.data;
    },

    /**
     * Lấy danh sách videos
     */
    async getVideos(params?: {
        page?: number;
        limit?: number;
        status?: string;
    }): Promise<ApiResponse<{
        videos: GeneratedVideo[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
    }>> {
        const response = await api.get('/ai/video', { params });
        return response.data;
    },

    /**
     * Lấy chi tiết video
     */
    async getVideo(videoId: string): Promise<ApiResponse<{ video: GeneratedVideo }>> {
        const response = await api.get(`/ai/video/${videoId}`);
        return response.data;
    },

    /**
     * Kiểm tra status video
     */
    async checkVideoStatus(videoId: string): Promise<ApiResponse<{
        status: string;
        progress: number;
        resultUrl?: string;
    }>> {
        const response = await api.get(`/ai/video/${videoId}/status`);
        return response.data;
    },

    /**
     * Cancel video generation
     */
    async cancelVideo(videoId: string): Promise<void> {
        await api.post(`/ai/video/${videoId}/cancel`);
    },

    /**
     * Xóa video
     */
    async deleteVideo(videoId: string): Promise<void> {
        await api.delete(`/ai/video/${videoId}`);
    },

    /**
     * Lấy public gallery
     */
    async getVideoGallery(params?: {
        page?: number;
        limit?: number;
    }): Promise<ApiResponse<{
        videos: GeneratedVideo[];
        pagination: { page: number; limit: number; total: number };
    }>> {
        const response = await api.get('/ai/video/gallery', { params });
        return response.data;
    },

    // ==================== GENERATIVE FILL ====================

    /**
     * Lấy danh sách features
     */
    async getGenerativeFillFeatures(): Promise<ApiResponse<{
        features: GenerativeFillFeature[];
        aspectRatios: string[];
        aiModels: string[];
    }>> {
        const response = await api.get('/ai/generative-fill/features');
        return response.data;
    },

    /**
     * Xử lý ảnh với Generative Fill
     */
    async processGenerativeFill(data: GenerativeFillRequest): Promise<GenerativeFillResponse> {
        const response = await api.post('/ai/generative-fill', data);
        return response.data;
    },

    /**
     * Lấy lịch sử Generative Fill
     */
    async getGenerativeFillHistory(params?: {
        page?: number;
        limit?: number;
        featureType?: string;
        status?: string;
    }): Promise<ApiResponse<{
        records: GenerativeFillRecord[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
    }>> {
        const response = await api.get('/ai/generative-fill', { params });
        return response.data;
    },

    /**
     * Lấy chi tiết record
     */
    async getGenerativeFillRecord(id: string): Promise<ApiResponse<{ record: GenerativeFillRecord }>> {
        const response = await api.get(`/ai/generative-fill/${id}`);
        return response.data;
    },

    /**
     * Xóa record
     */
    async deleteGenerativeFillRecord(id: string): Promise<void> {
        await api.delete(`/ai/generative-fill/${id}`);
    },

    /**
     * Lưu ảnh generative fill yêu thích vào ImageGenerations (tự động xóa sau 7 ngày)
     */
    async saveGenerativeFillImage(data: {
        featureType: string;
        prompt: string;
        resultUrl: string;
        originalImage?: string;
        referenceImage?: string;
        config?: Record<string, any>;
        processingTime?: number;
    }): Promise<GeneratedImage> {
        const response = await api.post('/ai/generative-fill/save', data);
        return response.data.image || response.data;
    },

    /**
     * Bỏ lưu ảnh generative fill (xóa khỏi history)
     */
    async unsaveGenerativeFillImage(id: string): Promise<void> {
        await api.delete(`/ai/generative-fill/${id}/unsave`);
    },

    /**
     * Proxy download image to avoid CORS issues in production
     * Handles both external URLs, cloud storage URLs, and base64 data URLs
     */
    async proxyDownloadImage(imageUrl: string): Promise<Blob> {
        // Handle base64 data URL directly on client side
        if (imageUrl.startsWith('data:')) {
            const matches = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (matches) {
                const mimeType = matches[1];
                const base64Data = matches[2];
                const binaryString = atob(base64Data);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }
                return new Blob([bytes], { type: mimeType });
            }
            throw new Error('Invalid base64 data URL format');
        }

        // For http URLs and cloud storage URLs, use proxy
        const response = await api.post('/ai/proxy-download', { imageUrl }, {
            responseType: 'blob',
        });
        return response.data;
    },

    /**
     * Lấy thống kê sử dụng
     */
    async getGenerativeFillStats(): Promise<ApiResponse<{ stats: GenerativeFillStats[] }>> {
        const response = await api.get('/ai/generative-fill/stats');
        return response.data;
    },

    /**
     * Lấy danh sách quick actions (public endpoint, chỉ active)
     */
    async getQuickActions(params?: {
        category?: string;
        component?: string;
    }): Promise<ApiResponse<{ data: QuickAction[] }>> {
        const response = await api.get('/ai/quick-actions', { params });
        return response.data;
    },

    /**
     * Phân tích ảnh và tạo mô tả tự động sử dụng Gemini AI
     */
    async analyzeImage(data: {
        image: string;
        prompt?: string;
    }): Promise<ApiResponse<{
        description: string;
        analysis?: string;
        tokensUsed?: number;
        processingTime?: number;
    }>> {
        const response = await api.post('/ai/analyze-image', data);
        return response.data;
    },

    // ==================== CLOUD STORAGE ====================

    /**
     * Upload ảnh lên cloud storage
     */
    async uploadToCloud(data: {
        imageData: string;
        filename?: string;
        metadata?: Record<string, any>;
    }): Promise<CloudUploadResponse> {
        const response = await api.post('/cloud/upload', data);
        return response.data;
    },

    /**
     * Lấy danh sách ảnh từ cloud của user hiện tại
     */
    async getCloudImages(): Promise<CloudImagesResponse> {
        const response = await api.get('/cloud/images');
        return response.data;
    },

    /**
     * Lấy ảnh cụ thể từ cloud (của user hiện tại)
     */
    async getMyCloudImage(filename: string): Promise<Blob> {
        const response = await api.get(`/cloud/my-image/${filename}`, {
            responseType: 'blob',
        });
        return response.data;
    },

    /**
     * Lấy ảnh từ cloud bằng userEmail và filename (public endpoint)
     */
    async getCloudImage(userEmail: string, filename: string): Promise<Blob> {
        const response = await api.get(`/cloud/image/${encodeURIComponent(userEmail)}/${encodeURIComponent(filename)}`, {
            responseType: 'blob',
        });
        return response.data;
    },

    /**
     * Xóa ảnh khỏi cloud
     */
    async deleteCloudImage(filename: string): Promise<void> {
        await api.delete(`/cloud/image/${filename}`);
    },

    /**
     * Xóa nhiều ảnh khỏi cloud
     */
    async deleteMultipleCloudImages(filenames: string[]): Promise<CloudDeleteMultipleResponse> {
        const response = await api.delete('/cloud/images', {
            data: { filenames }
        });
        return response.data;
    },

    /**
     * Lấy thông tin dung lượng cloud storage của user
     */
    async getCloudStorageUsage(): Promise<CloudStorageUsageResponse> {
        const response = await api.get('/cloud/storage');
        return response.data;
    },

    /**
     * Lấy thông tin chi tiết của một ảnh trên cloud
     */
    async getCloudImageInfo(filename: string): Promise<CloudImageInfoResponse> {
        const response = await api.get(`/cloud/image-info/${filename}`);
        return response.data;
    },

    /**
     * Đổi tên ảnh trên cloud
     */
    async renameCloudImage(filename: string, newFilename: string): Promise<CloudRenameResponse> {
        const response = await api.put(`/cloud/image/${filename}/rename`, { newFilename });
        return response.data;
    },

    /**
     * Kiểm tra kết nối cloud storage
     */
    async checkCloudHealth(): Promise<CloudHealthResponse> {
        const response = await api.get('/cloud/health');
        return response.data;
    },

    /**
     * Tạo URL hiển thị cho ảnh cloud
     * Chuyển đổi cloud path thành URL có thể truy cập
     * @param userEmail - User email (sử dụng làm folder trên cloud)
     * @param filename - Tên file
     */
    getCloudImageUrl(userEmail: string, filename: string): string {
        return `${api.defaults.baseURL}/cloud/image/${encodeURIComponent(userEmail)}/${encodeURIComponent(filename)}`;
    },
};

// Types cho Generative Fill
export interface GenerativeFillFeature {
    type: string;
    name: string;
    nameVi: string;
    description: string;
    descriptionVi: string;
    icon: string;
    requiresReference: boolean;
}

export interface GenerativeFillRequest {
    featureType: string;
    originalImage: string;
    referenceImage?: string;
    prompt: string;
    config?: {
        aiModel?: string;
        aspectRatio?: string;
        numImages?: number;
        additionalParams?: Record<string, unknown>;
    };
}

export interface GenerativeFillResponse {
    success: boolean;
    message: string;
    data: {
        id: string;
        status: string;
        featureType: string;
        resultImages: Array<{
            url: string;
            thumbnailUrl?: string;
            createdAt: string;
        }>;
        processingTime?: number;
    };
}

export interface GenerativeFillRecord {
    _id: string;
    featureType: string;
    originalImage: string;
    referenceImage?: string;
    prompt: string;
    config: {
        aiModel: string;
        aspectRatio: string;
        numImages: number;
    };
    status: string;
    resultImages: Array<{
        url: string;
        thumbnailUrl?: string;
        createdAt: string;
    }>;
    error?: string;
    processingTime?: number;
    createdAt: string;
}

export interface GenerativeFillStats {
    _id: string;
    count: number;
    totalImages: number;
    totalTokens: number;
    totalCost: number;
}

// ==================== CLOUD STORAGE TYPES ====================

export interface CloudUploadResponse {
    success: boolean;
    message: string;
    file: {
        filename: string;
        path: string;
        url: string;
        size?: number;
        mimeType?: string;
    };
}

export interface CloudImageItem {
    filename: string;
    basename: string;
    lastmod: string;
    size: number;
    type: 'file' | 'directory';
    etag?: string;
    mime?: string;
}

export interface CloudImagesResponse {
    success: boolean;
    images: CloudImageItem[];
    total: number;
}

export interface CloudDeleteMultipleResponse {
    success: boolean;
    message: string;
    results: {
        success: string[];
        failed: Array<{ filename: string; error: string }>;
    };
}

export interface CloudStorageUsageResponse {
    success: boolean;
    storage: {
        used: number;
        usedFormatted: string;
        fileCount: number;
    };
}

export interface CloudImageInfoResponse {
    success: boolean;
    info: {
        filename: string;
        path: string;
        size: number;
        sizeFormatted: string;
        lastModified: string;
        contentType?: string;
        etag?: string;
    };
}

export interface CloudRenameResponse {
    success: boolean;
    message: string;
    file: {
        oldFilename: string;
        newFilename: string;
        newPath: string;
    };
}

export interface CloudHealthResponse {
    success: boolean;
    message: string;
    connected: boolean;
}

export interface QuickAction {
    _id?: string;
    id: string;
    labelVi: string;
    labelEn: string;
    promptEn: string;
    promptVi: string;
    order: number;
    isActive: boolean;
}

export default aiService;
