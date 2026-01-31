/**
 * Usage Types
 */

export interface TokenUsage {
    used: number;
    limit: number;
    percentage: number;
}

export interface ImageUsage {
    count: number;
    limit: number;
    percentage: number;
}

export interface VideoUsage {
    count: number;
    limit: number;
    percentage: number;
}

export interface UsageStats {
    tokens: TokenUsage;
    images: ImageUsage;
    videos: VideoUsage;
    chatRequests?: {
        used: number;
        limit: number;
        remaining: number;
        percentUsed: string;
        isUnlimited: boolean;
    };
    totalCost: number;
    billingPeriod: {
        start: string;
        end: string;
    };
}

export interface UsageResponse {
    success: boolean;
    data: {
        usage: UsageStats;
    };
}

export interface QuotaResponse {
    success: boolean;
    data: {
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
    };
}

export interface DashboardStats {
    usage: UsageStats;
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
    stats: {
        totalChats: number;
        totalImages: number;
        totalVideos: number;
    };
    totalChats: number;
    totalImages: number;
    totalVideos: number;
    tokensUsedToday: number;
    tokenUsage: { used: number; limit: number };
    imageUsage: { used: number; limit: number };
    videoUsage: { used: number; limit: number };
    plan: string;
}

export interface DashboardUsageData {
    month: string;
    plan: string;
    tokens: {
        used: number;
        limit: number;
        remaining: number;
        percentUsed: string;
    };
    images: {
        used: number;
        limit: number;
        remaining: number;
        percentUsed: string;
    };
    videos: {
        used: number;
        limit: number;
        remaining: number;
        percentUsed: string;
    };
    chatRequests?: {
        used: number;
        limit: number;
        remaining: number;
        percentUsed: string;
        isUnlimited: boolean;
    };
    imageUsage?: {
        used: number;
        limit: number;
        remaining: number;
    };
    estimatedCost: number;
    costBreakdown: any;
    apiRequests: any;
}

export interface DashboardQuotaData {
    tokens: { remaining: number; limit: number; percentRemaining: string };
    images: { remaining: number; limit: number; percentRemaining: string };
    videos: { remaining: number; limit: number; percentRemaining: string };
}

export interface DashboardResponse {
    success: boolean;
    data: {
        usage: DashboardUsageData;
        quota: DashboardQuotaData;
        stats: {
            totalChats: number;
            totalImages: number;
            totalVideos: number;
        };
        plan: string;
        recentChats?: any[];
        recentImages?: any[];
    };
}
