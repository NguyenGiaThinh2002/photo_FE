/**
 * Chat Types
 */

export type MessageRole = 'user' | 'assistant' | 'system';

// AI Providers
export type AIProvider = 'gemini' | 'openai';

// Gemini Models
export type GeminiModel =
    | 'gemini-2.0-flash'
    | 'gemini-2.5-flash'
    | 'gemini-2.5-pro'
    | 'gemini-1.5-pro'
    | 'gemini-1.5-flash'
    | 'gemini-2.5-flash-image';

// OpenAI Models
export type OpenAIModel =
    | 'gpt-4o'
    | 'gpt-4o-mini'
    | 'gpt-4-turbo-preview'
    | 'gpt-4'
    | 'gpt-3.5-turbo';

// Image Models
export type ImageModel =
    | 'gemini-2.5-flash-image'
    | 'dall-e-3'
    | 'dall-e-2';

// Combined AI Model type
export type AIModel = GeminiModel | OpenAIModel | ImageModel;

export interface ChatMessage {
    _id?: string;
    role: MessageRole;
    content: string;
    timestamp: string;
    tokenCount?: number;
}

export interface ChatSession {
    _id: string;
    userId: string;
    title: string;
    model: string;
    messages?: ChatMessage[]; // Optional vì khi list không trả về messages
    messageCount?: number; // Số lượng tin nhắn
    totalTokens: number;
    status: 'active' | 'archived' | 'deleted';
    createdAt: string;
    updatedAt: string;
}

export interface ChatRequest {
    message: string;
    sessionId?: string;
    model?: AIModel;
    history?: Array<{ role: string; content: string }>;
    autoSave?: boolean;
}

export interface ChatResponse {
    success: boolean;
    message: string;
    data: {
        response: string;
        sessionId: string;
        session?: ChatSession;
        isNewSession?: boolean;
        tokensUsed: number;
        cost: number;
    };
    chatQuota?: {
        hasQuota: boolean;
        used: number;
        limit: number;
        remaining: number;
        isUnlimited: boolean;
    };
}

export interface SessionsResponse {
    sessions: ChatSession[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// Model info for UI
export interface ModelInfo {
    id: string;
    name: string;
    provider: AIProvider;
    description: string;
    maxTokens: number;
    supportedFeatures: string[];
    tier: 'free' | 'pro' | 'enterprise';
}

// Available models
export const AVAILABLE_CHAT_MODELS: ModelInfo[] = [
    // Gemini Models
    {
        id: 'gemini-2.0-flash',
        name: 'Gemini 2.0 Flash',
        provider: 'gemini',
        description: 'Mô hình nhanh và đa năng nhất của Google',
        maxTokens: 1000000,
        supportedFeatures: ['chat', 'code', 'analysis'],
        tier: 'free',
    },
    {
        id: 'gemini-1.5-flash',
        name: 'Gemini 1.5 Flash',
        provider: 'gemini',
        description: 'Mô hình cân bằng giữa tốc độ và chất lượng',
        maxTokens: 1000000,
        supportedFeatures: ['chat', 'code'],
        tier: 'free',
    },
    {
        id: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        provider: 'gemini',
        description: 'Mô hình mạnh nhất với context lớn',
        maxTokens: 2000000,
        supportedFeatures: ['chat', 'code', 'analysis', 'reasoning'],
        tier: 'pro',
    },
    // OpenAI Models
    {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        provider: 'openai',
        description: 'Mô hình GPT-4o nhỏ gọn, nhanh và tiết kiệm',
        maxTokens: 128000,
        supportedFeatures: ['chat', 'code'],
        tier: 'free',
    },
    {
        id: 'gpt-4o',
        name: 'GPT-4o',
        provider: 'openai',
        description: 'Mô hình mạnh nhất của OpenAI',
        maxTokens: 128000,
        supportedFeatures: ['chat', 'code', 'analysis', 'reasoning'],
        tier: 'pro',
    },
    {
        id: 'gpt-4-turbo-preview',
        name: 'GPT-4 Turbo',
        provider: 'openai',
        description: 'GPT-4 được tối ưu hóa cho tốc độ',
        maxTokens: 128000,
        supportedFeatures: ['chat', 'code', 'analysis'],
        tier: 'pro',
    },
    {
        id: 'gpt-3.5-turbo',
        name: 'GPT-3.5 Turbo',
        provider: 'openai',
        description: 'Mô hình cơ bản, nhanh và tiết kiệm',
        maxTokens: 16385,
        supportedFeatures: ['chat', 'code'],
        tier: 'free',
    },
];

export const AVAILABLE_IMAGE_MODELS: ModelInfo[] = [
    // Google Gemini
    {
        id: 'gemini-2.5-flash-image',
        name: 'Gemini 2.5 Flash Image',
        provider: 'gemini',
        description: 'Tạo và chỉnh sửa ảnh với Google Gemini',
        maxTokens: 0,
        supportedFeatures: ['image-generation', 'image-edit'],
        tier: 'free',
    },
    // OpenAI DALL-E
    {
        id: 'dall-e-2',
        name: 'DALL-E 2',
        provider: 'openai',
        description: 'Tạo ảnh nhanh, hỗ trợ variations',
        maxTokens: 0,
        supportedFeatures: ['image-generation', 'image-edit', 'variations'],
        tier: 'free',
    },
    {
        id: 'dall-e-3',
        name: 'DALL-E 3',
        provider: 'openai',
        description: 'Tạo ảnh chất lượng cao nhất của OpenAI',
        maxTokens: 0,
        supportedFeatures: ['image-generation', 'high-quality'],
        tier: 'pro',
    },
    // OpenAI GPT-Image (mới)
    {
        id: 'gpt-image-1',
        name: 'GPT Image',
        provider: 'openai',
        description: 'Mô hình mới nhất, chỉnh sửa ảnh thông minh',
        maxTokens: 0,
        supportedFeatures: ['image-generation', 'image-edit', 'inpainting', 'outpainting'],
        tier: 'pro',
    },
];
