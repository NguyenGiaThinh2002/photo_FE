/**
 * History Service
 * Xử lý history API calls
 */

import api from './api';
import { ChatSession, GeneratedImage, ApiResponse } from '@/types';

export const historyService = {
    /**
     * Lấy tất cả history
     */
    async getAll(limit: number = 20): Promise<ApiResponse<{
        chats: ChatSession[];
        images: GeneratedImage[];
    }>> {
        const response = await api.get(`/history?limit=${limit}`);
        return response.data;
    },

    /**
     * Lấy statistics
     */
    async getStats(): Promise<ApiResponse<{
        stats: {
            totalChats: number;
            totalImages: number;
            totalTokensUsed: number;
        };
    }>> {
        const response = await api.get('/history/stats');
        return response.data;
    },

    // ==================== CHAT HISTORY ====================

    /**
     * Lấy lịch sử chat
     */
    async getChatHistory(params?: {
        page?: number;
        limit?: number;
        status?: string;
        search?: string;
    }): Promise<{
        sessions: ChatSession[];
        pagination: { page: number; limit: number; total: number; pages: number };
    }> {
        const response = await api.get('/history/chat', { params });
        return response.data.data;
    },

    /**
     * Lấy chi tiết chat session
     */
    async getChatDetail(sessionId: string): Promise<ApiResponse<{ session: ChatSession }>> {
        const response = await api.get(`/history/chat/${sessionId}`);
        return response.data;
    },

    /**
     * Xóa chat session
     */
    async deleteChatSession(sessionId: string): Promise<void> {
        await api.delete(`/history/chat/${sessionId}`);
    },

    // ==================== IMAGE HISTORY ====================

    /**
     * Lấy lịch sử image
     */
    async getImageHistory(params?: {
        page?: number;
        limit?: number;
        status?: string;
        search?: string;
    }): Promise<{
        images: GeneratedImage[];
        pagination: { page: number; limit: number; total: number; pages: number };
    }> {
        const response = await api.get('/history/image', { params });
        return response.data.data;
    },

    /**
     * Lấy chi tiết image
     */
    async getImageDetail(imageId: string): Promise<ApiResponse<{ image: GeneratedImage }>> {
        const response = await api.get(`/history/image/${imageId}`);
        return response.data;
    },

    /**
     * Xóa image
     */
    async deleteImage(imageId: string): Promise<void> {
        await api.delete(`/history/image/${imageId}`);
    },

    // ==================== VIDEO HISTORY ====================

    /**
     * Lấy lịch sử video
     */
    async getVideoHistory(params?: {
        page?: number;
        limit?: number;
        status?: string;
        search?: string;
    }): Promise<{
        videos: any[];
        pagination: { page: number; limit: number; total: number; pages: number };
    }> {
        const response = await api.get('/history/video', { params });
        return response.data.data || { videos: [], pagination: { page: 1, limit: 12, total: 0, pages: 0 } };
    },

    /**
     * Lấy chi tiết video
     */
    async getVideoDetail(videoId: string): Promise<ApiResponse<{ video: any }>> {
        const response = await api.get(`/history/video/${videoId}`);
        return response.data;
    },

    /**
     * Xóa video
     */
    async deleteVideo(videoId: string): Promise<void> {
        await api.delete(`/history/video/${videoId}`);
    },

    // ==================== RATING ====================

    /**
     * Rate một generation
     */
    async rate(data: {
        type: 'chat' | 'image' | 'video';
        id: string;
        rating: number;
        feedback?: string;
    }): Promise<void> {
        await api.post(`/history/${data.type}/${data.id}/rate`, { rating: data.rating, feedback: data.feedback });
    },
};

export default historyService;
