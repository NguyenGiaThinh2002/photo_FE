/**
 * User Service
 * Xử lý user API calls
 */

import api from './api';
import { User, UsageResponse, DashboardResponse, ApiResponse } from '@/types';

export const userService = {
    /**
     * Lấy thông tin user hiện tại
     */
    async getMe(): Promise<User> {
        const response = await api.get<ApiResponse<{ user: User }>>('/user/me');
        return response.data.data.user;
    },

    /**
     * Lấy thông tin usage
     */
    async getUsage(): Promise<UsageResponse> {
        const response = await api.get<UsageResponse>('/user/usage');
        return response.data;
    },

    /**
     * Lấy quota còn lại
     */
    async getQuota(): Promise<ApiResponse<{
        quota: {
            tokens: { remaining: number; limit: number };
            images: { remaining: number; limit: number };
            videos: { remaining: number; limit: number };
            chatRequests?: {
                used: number;
                remaining: number;
                limit: number;
                isUnlimited: boolean;
            };
        };
    }>> {
        const response = await api.get('/user/quota');
        return response.data;
    },

    /**
     * Lấy dashboard stats
     */
    async getDashboard(): Promise<DashboardResponse> {
        const response = await api.get<DashboardResponse>('/user/dashboard');
        return response.data;
    },

    /**
     * Cập nhật profile
     */
    async updateProfile(data: {
        firstName?: string;
        lastName?: string;
    }): Promise<User> {
        const response = await api.patch<ApiResponse<{ user: User }>>('/user/profile', data);
        return response.data.data.user;
    },

    /**
     * Lấy recent activity
     */
    async getActivity(limit: number = 10): Promise<ApiResponse<{
        items: Array<{
            type: string;
            data: unknown;
            createdAt: string;
        }>;
    }>> {
        const response = await api.get(`/user/activity?limit=${limit}`);
        return response.data;
    },

    /**
     * Lấy thông tin API status và quota
     */
    async getApiStatus(): Promise<ApiResponse<{
        apiKey: {
            status: string;
            isValid: boolean;
            message: string;
            responseTime?: string;
            usageMetadata?: {
                promptTokenCount: number;
                candidatesTokenCount: number;
                totalTokenCount: number;
            };
            keyInfo?: {
                maskedKey: string;
                provider: string;
            };
            errorCode?: string;
            error?: string;
        };
        systemUsage: {
            month: string;
            totalTokensUsed: number;
            totalImagesUsed: number;
            totalVideosUsed: number;
            totalApiRequests: number;
            totalEstimatedCost: number;
            activeUsers: number;
        };
        quota: {
            pricingTier: string;
            tierInfo: {
                name: string;
                description: string;
                requestsPerMinute: number;
                requestsPerDay: number | string;
                tokensPerMinute: number;
                inputTokenPrice: number;
                outputTokenPrice: number;
            };
            limits: {
                requestsPerMinute: { value: number; unit: string; label: string };
                requestsPerDay: { value: number | string; unit: string; label: string };
                tokensPerMinute: { value: number; unit: string; label: string };
            };
            pricing: {
                inputTokenPrice: number;
                outputTokenPrice: number;
                currency: string;
                per: string;
            };
        };
        lastChecked: string;
    }>> {
        const response = await api.get('/user/api-status');
        return response.data;
    },

    /**
     * Kiểm tra trạng thái API key
     */
    async checkApiKey(): Promise<ApiResponse<{
        status: string;
        isValid: boolean;
        message: string;
    }>> {
        const response = await api.get('/user/api-key-check');
        return response.data;
    },

    /**
     * Lấy danh sách providers có key khả dụng
     */
    async getAvailableProviders(): Promise<ApiResponse<{
        providers: {
            gemini: boolean;
            openai: boolean;
            source: 'system' | 'personal';
            availableModels: {
                chat: string[];
                image: string[];
            };
        };
    }>> {
        const response = await api.get('/user/available-providers');
        return response.data;
    },
};

export default userService;
