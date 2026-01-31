/**
 * Admin Service
 * API calls cho admin panel
 */

import api from './api';

export interface DashboardStats {
    users: {
        total: number;
        active: number;
        inactive: number;
        newThisMonth: number;
        growthRate: number;
        byRole: Record<string, number>;
        byPlan: Record<string, number>;
    };
    usage: {
        totalTokens: number;
        totalImages: number;
        totalApiCalls: number;
        thisMonth: {
            tokens: number;
            images: number;
            apiCalls: number;
        };
    };
    revenue: {
        total: number;
        thisMonth: number;
        activeSubscriptions: number;
    };
}

export interface AdminUser {
    _id: string;
    email: string;
    role: string;
    plan: string;
    planExpiresAt?: string | null;
    isActive: boolean;
    isAdmin: boolean;
    profile: {
        firstName?: string;
        lastName?: string;
        avatar?: string;
    };
    isEmailVerified: boolean;
    lastLogin?: string;
    createdAt: string;
    updatedAt: string;
    lastUsage?: {
        tokensUsed: number;
        imagesGenerated: number;
        apiCalls: number;
    };
    activities?: {
        chatRemaining: number;
        imageRemaining: number;
    };
}

export interface UserDetail extends Omit<AdminUser, 'activities'> {
    usageHistory: Array<{
        _id: string;
        tokensUsed: number;
        imagesGenerated: number;
        apiCalls: number;
        createdAt: string;
    }>;
    subscriptions: Array<{
        _id: string;
        plan: string;
        status: string;
        price: number;
        startDate: string;
        endDate?: string;
    }>;
    activities: {
        chatSessions: number;
        images: number;
        videos: number;
        generativeFills: number;
        total: number;
    };
}

export interface Subscription {
    _id: string;
    userId: {
        _id: string;
        email: string;
        profile?: {
            firstName?: string;
            lastName?: string;
        };
    };
    plan: string;
    status: string;
    price: number;
    stripeSubscriptionId?: string;
    startDate: string | null;
    endDate?: string | null;
    currentPeriodStart?: string | null;
    currentPeriodEnd?: string | null;
    billingPeriod?: string;
    createdAt: string;
}

export interface ApiKeyStats {
    apiKey: {
        isValid: boolean;
        lastChecked: string;
        responseTime: number;
        error?: string;
    };
    quota: {
        pricingTier: string;
        limits: {
            requestsPerMinute: { value: number; displayValue: string };
            requestsPerDay: { value: number | string; displayValue: string };
            tokensPerMinute: { value: number; displayValue: string };
        };
        estimatedCost: string;
    };
    detailedUsage: {
        today: { tokens: number; apiCalls: number };
        thisMonth: { tokens: number; apiCalls: number };
    };
}

// Multi API Key Types
export interface ApiKeyItem {
    _id: string;
    name: string;
    maskedKey: string;
    provider: 'gemini' | 'openai' | 'anthropic' | 'other';
    status: 'active' | 'inactive' | 'error' | 'rate_limited' | 'expired';
    isEnabled: boolean;
    pricingTier: 'free' | 'pay-as-you-go' | 'enterprise';
    priority: number;
    weight: number;
    usage: {
        totalRequests: number;
        totalTokens: number;
        lastUsed?: string;
        todayRequests: number;
        todayTokens: number;
        todayResetAt: string;
        minuteRequests: number;
        minuteTokens: number;
        minuteResetAt: string;
    };
    health: {
        isHealthy: boolean;
        lastChecked?: string;
        responseTime?: number;
        consecutiveErrors: number;
        lastError?: string;
        lastErrorAt?: string;
    };
    rateLimits: {
        requestsPerMinute: number;
        requestsPerDay: number;
        tokensPerMinute: number;
    };
    notes?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ApiKeysStatsResponse {
    stats: {
        total: number;
        byStatus: {
            active: number;
            inactive: number;
            error: number;
            rate_limited: number;
            expired: number;
        };
        byPricingTier: {
            free: number;
            'pay-as-you-go': number;
            enterprise: number;
        };
        totalUsage: {
            requests: number;
            tokens: number;
            todayRequests: number;
            todayTokens: number;
        };
        healthStats: {
            healthy: number;
            unhealthy: number;
            avgResponseTime: number;
        };
    };
    // keys array removed - use getApiKeysList for paginated keys
}

export interface CreateApiKeyData {
    name: string;
    key: string;
    provider?: 'gemini' | 'openai' | 'anthropic' | 'other';
    pricingTier?: 'free' | 'pay-as-you-go' | 'enterprise';
    rateLimits?: {
        requestsPerMinute: number;
        requestsPerDay: number;
        tokensPerMinute: number;
    };
    priority?: number;
    weight?: number;
    notes?: string;
}

export interface UpdateApiKeyData {
    name?: string;
    key?: string;
    isEnabled?: boolean;
    pricingTier?: 'free' | 'pay-as-you-go' | 'enterprise';
    rateLimits?: {
        requestsPerMinute: number;
        requestsPerDay: number;
        tokensPerMinute: number;
    };
    priority?: number;
    weight?: number;
    notes?: string;
}

export interface HealthCheckResult {
    keyId: string;
    name: string;
    maskedKey?: string;
    provider?: string;
    isHealthy: boolean;
    status?: string;
    responseTime?: number;
    model?: string;
    error?: string;
    warning?: string;
    usageMetadata?: {
        promptTokenCount: number;
        candidatesTokenCount: number;
        totalTokenCount: number;
    };
    rateLimits?: {
        requestsPerMinute: number;
        requestsPerDay: number;
        tokensPerMinute: number;
    };
    currentUsage?: {
        todayRequests: number;
        todayTokens: number;
        totalRequests: number;
        totalTokens: number;
        minuteRequests: number;
        minuteTokens: number;
        lastUsed?: string;
    };
    pricingTier?: string;
    lastChecked?: string;
}

export interface HealthCheckAllResult {
    total: number;
    healthy: number;
    unhealthy: number;
    results: HealthCheckResult[];
}

export interface ValidateKeyResult {
    isValid: boolean;
    responseTime: number;
    error?: string;
    warning?: string;
}

export interface UsageAnalytics {
    period: string;
    usageByDay: Array<{
        date: string;
        tokens: number;
        images: number;
        apiCalls: number;
        activeUsers: number;
    }>;
    topUsers: Array<{
        userId: string;
        email: string;
        profile?: { firstName?: string; lastName?: string };
        totalTokens: number;
        totalImages: number;
        totalApiCalls: number;
    }>;
    summary: {
        totalTokens: number;
        totalImages: number;
        totalApiCalls: number;
        avgDailyUsers: number;
    };
}

export interface RevenueStats {
    summary: {
        totalRevenue: number;
        thisMonthRevenue: number;
        activeSubscriptions: number;
        totalSubscriptions: number;
        newSubscriptionsThisMonth: number;
    };
    revenueByPlan: Array<{
        plan: string;
        planName: string;
        count: number;
        activeCount: number;
        pricePerMonth: number;
        totalRevenue: number;
    }>;
    revenueByDay: Array<{
        date: string;
        subscriptions: number;
        revenue: number;
    }>;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

class AdminService {
    /**
     * Lấy thống kê dashboard
     */
    async getDashboardStats(): Promise<DashboardStats> {
        const response = await api.get('/admin/dashboard');
        return response.data.data;
    }

    /**
     * Lấy danh sách users
     */
    async getUsers(params?: {
        page?: number;
        limit?: number;
        search?: string;
        role?: string;
        plan?: string;
        isActive?: boolean;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
    }): Promise<{ users: AdminUser[]; pagination: PaginatedResponse<AdminUser>['pagination'] }> {
        const response = await api.get('/admin/users', { params });
        return response.data.data;
    }

    /**
     * Lấy chi tiết user
     */
    async getUserDetail(userId: string): Promise<{ user: AdminUser; usageHistory: any[]; subscriptions: any[]; activities: UserDetail['activities'] }> {
        const response = await api.get(`/admin/users/${userId}`);
        return response.data.data;
    }

    /**
     * Cập nhật user
     */
    async updateUser(userId: string, data: Partial<{
        role: string;
        plan: string;
        isActive: boolean;
        isAdmin: boolean;
        profile: { firstName?: string; lastName?: string };
    }>): Promise<AdminUser> {
        const response = await api.put(`/admin/users/${userId}`, data);
        return response.data.data;
    }

    /**
     * Xóa user
     */
    async deleteUser(userId: string): Promise<void> {
        await api.delete(`/admin/users/${userId}`);
    }

    /**
     * Tạo user mới (admin only)
     */
    async createUser(data: {
        email: string;
        password?: string;
        role?: 'user' | 'admin';
        plan?: 'free' | 'basic' | 'pro' | 'premium' | 'enterprise';
        isAdmin?: boolean;
        profile?: {
            firstName?: string;
            lastName?: string;
        };
        initialImageCredits?: number;
        initialChatCredits?: number;
    }): Promise<{
        user: AdminUser;
        tempPassword?: string;
        creditsGranted?: {
            imageCredits?: number;
            chatCredits?: number;
        };
    }> {
        const response = await api.post('/admin/users', data);
        return response.data.data;
    }

    /**
     * Toggle trạng thái user
     */
    async toggleUserStatus(userId: string): Promise<{ userId: string; isActive: boolean; message: string }> {
        const response = await api.post(`/admin/users/${userId}/toggle-status`);
        return response.data.data;
    }

    /**
     * Cấp thêm lượt tạo ảnh cho user
     */
    async grantImageCredits(userId: string, amount: number, reason?: string): Promise<{
        userId: string;
        email: string;
        firstName: string;
        lastName: string;
        amountGranted: number;
        previousBonus: number;
        newTotalBonus: number;
        totalLimit: number;
    }> {
        const response = await api.post(`/admin/users/${userId}/grant-credits`, { amount, reason });
        return response.data.data;
    }

    /**
     * Cấp thêm lượt chat cho user
     */
    async grantChatCredits(userId: string, amount: number, reason?: string): Promise<{
        userId: string;
        email: string;
        firstName: string;
        lastName: string;
        amountGranted: number;
        previousBonus: number;
        newTotalBonus: number;
        totalLimit: number;
    }> {
        const response = await api.post(`/admin/users/${userId}/grant-chat-credits`, { amount, reason });
        return response.data.data;
    }

    /**
     * Lấy lịch sử cấp lượt của user
     */
    async getCreditsHistory(userId: string): Promise<{
        user: {
            id: string;
            email: string;
            name: string;
            plan: string;
        };
        currentUsage: {
            imagesUsed: number;
            baseLimit: number;
            bonusImages: number;
            totalLimit: number;
            remaining: number;
        };
        history: Array<{
            amount: number;
            reason: string;
            grantedBy: string;
            grantedAt: string;
            previousBonus: number;
            newBonus: number;
        }>;
    }> {
        const response = await api.get(`/admin/users/${userId}/credits-history`);
        return response.data.data;
    }

    /**
     * Thu hồi lượt của user
     */
    async revokeCredits(userId: string, amount: number, creditType: 'image' | 'chat', reason?: string): Promise<{
        userId: string;
        email: string;
        amountRevoked: number;
        creditType: string;
        previousBonus: number;
        newBonus: number;
        totalLimit: number;
    }> {
        const response = await api.post(`/admin/users/${userId}/revoke-credits`, { amount, creditType, reason });
        return response.data.data;
    }

    /**
     * Cấp lượt hàng loạt cho nhiều user
     */
    async bulkGrantCredits(userIds: string[], amount: number, creditType: 'image' | 'chat', reason?: string): Promise<{
        success: Array<{ userId: string; email: string; amountGranted: number }>;
        failed: Array<{ userId: string; error: string }>;
    }> {
        const response = await api.post('/admin/users/bulk-grant-credits', { userIds, amount, creditType, reason });
        return response.data.data;
    }

    /**
     * Gia hạn thời gian gói dịch vụ cho user
     */
    async extendPlanDuration(userId: string, days: number, reason?: string): Promise<{
        userId: string;
        email: string;
        plan: string;
        oldExpiresAt: string | null;
        newExpiresAt: string;
        daysAdded: number;
        reason: string;
        daysRemaining: number;
    }> {
        const response = await api.post(`/admin/users/${userId}/extend-plan`, { days, reason });
        return response.data.data;
    }

    /**
     * Thay đổi gói dịch vụ cho user
     */
    async changePlan(userId: string, plan: string, durationDays?: number, reason?: string): Promise<{
        userId: string;
        email: string;
        oldPlan: string;
        newPlan: string;
        durationDays: number;
        planExpiresAt: string | null;
        reason: string;
    }> {
        const response = await api.post(`/admin/users/${userId}/change-plan`, { plan, durationDays, reason });
        return response.data.data;
    }

    /**
     * Lấy danh sách subscriptions
     */
    async getSubscriptions(params?: {
        page?: number;
        limit?: number;
        status?: string;
        plan?: string;
        userId?: string;
    }): Promise<{ subscriptions: Subscription[]; pagination: PaginatedResponse<Subscription>['pagination'] }> {
        const response = await api.get('/admin/subscriptions', { params });
        return response.data.data;
    }

    /**
     * Lấy thống kê API keys
     */
    async getApiKeyStats(): Promise<ApiKeyStats> {
        const response = await api.get('/admin/api-keys');
        return response.data.data;
    }

    /**
     * Lấy usage analytics
     */
    async getUsageAnalytics(period?: '7d' | '30d' | '90d'): Promise<UsageAnalytics> {
        const response = await api.get('/admin/analytics', { params: { period } });
        return response.data.data;
    }

    /**
     * Lấy thống kê doanh thu
     */
    async getRevenueStats(period?: '7d' | '30d' | '90d'): Promise<RevenueStats> {
        const response = await api.get('/admin/revenue-stats', { params: { period } });
        return response.data.data;
    }

    // ==================== MULTI API KEY MANAGEMENT ====================

    /**
     * Lấy danh sách API keys
     */
    async getApiKeysList(params?: {
        page?: number;
        limit?: number;
        provider?: string;
        status?: string;
        isEnabled?: boolean;
    }): Promise<{ apiKeys: ApiKeyItem[]; pagination: PaginatedResponse<ApiKeyItem>['pagination'] }> {
        const response = await api.get('/admin/api-keys/list', { params });
        return response.data.data;
    }

    /**
     * Lấy thống kê tổng hợp API keys
     */
    async getApiKeysOverview(provider?: string): Promise<ApiKeysStatsResponse> {
        const response = await api.get('/admin/api-keys/stats', { params: { provider } });
        return response.data.data;
    }

    /**
     * Tạo API key mới
     */
    async createApiKey(data: CreateApiKeyData): Promise<ApiKeyItem> {
        const response = await api.post('/admin/api-keys', data);
        return response.data.data;
    }

    /**
     * Lấy chi tiết API key
     */
    async getApiKeyDetail(keyId: string): Promise<ApiKeyItem> {
        const response = await api.get(`/admin/api-keys/${keyId}`);
        return response.data.data;
    }

    /**
     * Cập nhật API key
     */
    async updateApiKey(keyId: string, data: UpdateApiKeyData): Promise<ApiKeyItem> {
        const response = await api.put(`/admin/api-keys/${keyId}`, data);
        return response.data.data;
    }

    /**
     * Xóa API key
     */
    async deleteApiKey(keyId: string): Promise<void> {
        await api.delete(`/admin/api-keys/${keyId}`);
    }

    /**
     * Toggle trạng thái API key
     */
    async toggleApiKeyStatus(keyId: string): Promise<{ keyId: string; isEnabled: boolean; message: string }> {
        const response = await api.post(`/admin/api-keys/${keyId}/toggle`);
        return response.data.data;
    }

    /**
     * Health check một API key
     */
    async healthCheckApiKey(keyId: string): Promise<HealthCheckResult> {
        const response = await api.post(`/admin/api-keys/${keyId}/health-check`);
        return response.data.data;
    }

    /**
     * Health check tất cả API keys
     */
    async healthCheckAllApiKeys(provider?: string): Promise<HealthCheckAllResult> {
        const response = await api.post('/admin/api-keys/health-check-all', {}, { params: { provider } });
        return response.data.data;
    }

    /**
     * Validate một API key (không lưu)
     */
    async validateApiKey(key: string, provider?: string): Promise<ValidateKeyResult> {
        const response = await api.post('/admin/api-keys/validate', { key, provider });
        return response.data.data;
    }

    // ==================== Plan Management ====================

    /**
     * Lấy danh sách plans
     */
    async getPlans(params?: {
        page?: number;
        limit?: number;
        search?: string;
        isActive?: boolean;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
    }): Promise<{ plans: Plan[]; pagination: Pagination }> {
        const response = await api.get('/admin/plans', { params });
        return response.data.data;
    }

    /**
     * Lấy thống kê plans
     */
    async getPlanStats(): Promise<PlanStats> {
        const response = await api.get('/admin/plans/stats');
        return response.data.data;
    }

    /**
     * Lấy chi tiết plan
     */
    async getPlanById(planId: string): Promise<Plan> {
        const response = await api.get(`/admin/plans/${planId}`);
        return response.data.data;
    }

    /**
     * Tạo plan mới
     */
    async createPlan(data: CreatePlanData): Promise<Plan> {
        const response = await api.post('/admin/plans', data);
        return response.data.data;
    }

    /**
     * Cập nhật plan
     */
    async updatePlan(planId: string, data: UpdatePlanData): Promise<Plan> {
        const response = await api.put(`/admin/plans/${planId}`, data);
        return response.data.data;
    }

    /**
     * Xóa plan
     */
    async deletePlan(planId: string): Promise<void> {
        await api.delete(`/admin/plans/${planId}`);
    }

    /**
     * Toggle trạng thái plan
     */
    async togglePlanStatus(planId: string): Promise<Plan> {
        const response = await api.post(`/admin/plans/${planId}/toggle-status`);
        return response.data.data;
    }

    /**
     * Đồng bộ plan với Stripe
     */
    async syncPlanWithStripe(planId: string): Promise<Plan> {
        const response = await api.post(`/admin/plans/${planId}/sync-stripe`);
        return response.data.data;
    }

    /**
     * Seed default plans
     */
    async seedDefaultPlans(): Promise<void> {
        await api.post('/admin/plans/seed');
    }

    // ==================== Settings Management ====================

    /**
     * Get system settings
     */
    async getSettings(): Promise<SystemSettings> {
        const response = await api.get('/admin/settings');
        return response.data.data;
    }

    /**
     * Update system settings
     */
    async updateSettings(data: Partial<SystemSettings>): Promise<SystemSettings> {
        const response = await api.put('/admin/settings', data);
        return response.data.data;
    }

    /**
     * Clear cache
     */
    async clearCache(): Promise<{ success: boolean; message: string }> {
        const response = await api.post('/admin/settings/clear-cache');
        return response.data.data;
    }

    /**
     * Reset usage for all users
     */
    async resetUsage(): Promise<{ success: boolean; message: string; modifiedCount: number }> {
        const response = await api.post('/admin/settings/reset-usage');
        return response.data.data;
    }

    // ==================== Quick Actions Management ====================

    /**
     * Lấy danh sách quick actions
     */
    async getQuickActions(params?: {
        isActive?: boolean;
        category?: string;
        component?: string;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
    }): Promise<QuickAction[]> {
        const response = await api.get('/admin/quick-actions', { params });
        return response.data.data;
    }

    /**
     * Lấy chi tiết một quick action
     */
    async getQuickActionById(actionId: string): Promise<QuickAction> {
        const response = await api.get(`/admin/quick-actions/${actionId}`);
        return response.data.data;
    }

    /**
     * Tạo quick action mới
     */
    async createQuickAction(data: CreateQuickActionData): Promise<QuickAction> {
        const response = await api.post('/admin/quick-actions', data);
        return response.data.data;
    }

    /**
     * Cập nhật quick action
     */
    async updateQuickAction(actionId: string, data: UpdateQuickActionData): Promise<QuickAction> {
        const response = await api.put(`/admin/quick-actions/${actionId}`, data);
        return response.data.data;
    }

    /**
     * Xóa quick action
     */
    async deleteQuickAction(actionId: string): Promise<{ message: string; id: string }> {
        const response = await api.delete(`/admin/quick-actions/${actionId}`);
        return response.data.data;
    }

    /**
     * Toggle trạng thái active của quick action
     */
    async toggleQuickActionStatus(actionId: string): Promise<QuickAction> {
        const response = await api.post(`/admin/quick-actions/${actionId}/toggle-status`);
        return response.data.data;
    }

    // ==================== AI Features Management ====================

    /**
     * Lấy danh sách AI features
     */
    async getAIFeatures(params?: {
        isActive?: boolean;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
    }): Promise<AIFeature[]> {
        const response = await api.get('/admin/ai-features', { params });
        return response.data.data;
    }

    /**
     * Lấy chi tiết một AI feature
     */
    async getAIFeatureById(featureId: string): Promise<AIFeature> {
        const response = await api.get(`/admin/ai-features/${featureId}`);
        return response.data.data;
    }

    /**
     * Tạo AI feature mới
     */
    async createAIFeature(data: CreateAIFeatureData): Promise<AIFeature> {
        const response = await api.post('/admin/ai-features', data);
        return response.data.data;
    }

    /**
     * Cập nhật AI feature
     */
    async updateAIFeature(featureId: string, data: UpdateAIFeatureData): Promise<AIFeature> {
        const response = await api.put(`/admin/ai-features/${featureId}`, data);
        return response.data.data;
    }

    /**
     * Xóa AI feature
     */
    async deleteAIFeature(featureId: string): Promise<{ message: string }> {
        const response = await api.delete(`/admin/ai-features/${featureId}`);
        return response.data.data;
    }

    /**
     * Toggle trạng thái active của AI feature
     */
    async toggleAIFeatureStatus(featureId: string): Promise<AIFeature> {
        const response = await api.post(`/admin/ai-features/${featureId}/toggle-status`);
        return response.data.data;
    }
}

// ==================== Plan Types ====================

export interface Plan {
    _id: string;
    slug: string;
    name: string;
    description?: string;
    pricing: {
        monthly: number;
        currency: string;
    };
    stripe: {
        priceIdMonthly?: string;
        productId?: string;
    };
    limits: {
        images: number;
        videos: number;
        tokens: number;
        chatRequests: number;
        generativeFills: number;
        isUnlimited: boolean;
    };
    allowedModels: string[];
    features: {
        support: 'community' | 'email' | 'priority' | 'dedicated';
        apiAccess: boolean;
        premiumModels: boolean;
        hdDownload: boolean;
        noWatermark: boolean;
        priorityQueue: boolean;
    };
    displayFeatures: Array<{
        text: string;
        included: boolean;
    }>;
    isActive: boolean;
    isPopular: boolean;
    sortOrder: number;
    theme: {
        color: string;
        gradient: {
            from: string;
            to: string;
        };
    };
    trialDays: number;
    durationDays: number; // Thời hạn sử dụng gói (số ngày)
    createdAt: string;
    updatedAt: string;
}

export interface PlanStats {
    total: number;
    active: number;
    inactive: number;
    byPlan: Record<string, number>;
}

export interface CreatePlanData {
    slug: string;
    name: string;
    nameEn?: string; // English name
    description?: string;
    descriptionEn?: string; // English description
    pricing: {
        monthly: number;
        currency?: string;
    };
    stripe?: {
        priceIdMonthly?: string;
    };
    limits: {
        images: number;
        videos?: number;
        chatRequests?: number;
        generativeFills?: number;
        isUnlimited?: boolean;
    };
    allowedModels?: string[];
    features?: {
        support?: 'community' | 'email' | 'priority' | 'dedicated';
        apiAccess?: boolean;
        premiumModels?: boolean;
        hdDownload?: boolean;
        noWatermark?: boolean;
        priorityQueue?: boolean;
    };
    displayFeatures?: Array<{
        text: string;
        included: boolean;
    }>;
    displayFeaturesEn?: Array<{
        text: string;
        included: boolean;
    }>;
    isActive?: boolean;
    isPopular?: boolean;
    sortOrder?: number;
    theme?: {
        color?: string;
        gradient?: {
            from?: string;
            to?: string;
        };
    };
    trialDays?: number;
    durationDays?: number; // Thời hạn sử dụng gói (số ngày)
    durationMonths?: number; // Số tháng (0, 1, 3, 6, 12)
    tier?: string; // free, starter, grow, enterprise
    totalCredits?: number; // Tổng credits cho gói
    creditsPerMonth?: number; // Credits mỗi tháng
}

export type UpdatePlanData = Partial<CreatePlanData>;

export interface Pagination {
    page: number;
    limit: number;
    total: number;
    pages: number;
}

export interface ContactLink {
    _id?: string;
    name?: string;
    icon: 'facebook' | 'zalo' | 'telegram' | 'phone' | 'email' | 'website' | 'messenger' | 'instagram' | 'youtube' | 'tiktok' | 'twitter' | 'linkedin' | 'discord' | 'whatsapp';
    url: string;
    isActive: boolean;
}

export interface SystemSettings {
    _id?: string;
    siteName: string;
    siteDescription: string;
    supportEmail: string;
    maintenanceMode: boolean;
    allowRegistration: boolean;
    emailVerificationRequired: boolean;
    defaultPlan: 'free' | 'pro' | 'enterprise';
    maxFreeImages: number;
    maxFreeChats: number;
    contactLinks?: ContactLink[];
    updatedBy?: string;
    createdAt?: string;
    updatedAt?: string;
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
    category?: 'generativeFill' | 'backgroundReplace' | 'outfitChange' | 'hairstyleChange' | 'idPhotoEdit' | 'babyStudio' | 'photoRestore' | 'poseStudio' | 'trendAi';
    component?: string;
    createdBy?: {
        _id: string;
        email: string;
    };
    updatedBy?: {
        _id: string;
        email: string;
    };
    createdAt?: string;
    updatedAt?: string;
}

export interface CreateQuickActionData {
    id: string;
    labelVi: string;
    labelEn: string;
    promptEn: string;
    promptVi: string;
    order?: number;
    isActive?: boolean;
    category?: 'generativeFill' | 'backgroundReplace' | 'outfitChange' | 'hairstyleChange' | 'idPhotoEdit' | 'babyStudio' | 'photoRestore' | 'poseStudio' | 'trendAi';
    component?: string;
}

export type UpdateQuickActionData = Partial<CreateQuickActionData>;

// ==================== AI Feature Types ====================

export interface InternalComponent {
    value: string;
    labelVi: string;
    labelEn: string;
    order?: number;
}

export interface AIFeature {
    _id: string;
    featureType: string;
    name: string;
    nameVi: string;
    description?: string;
    descriptionVi?: string;
    icon: string;
    requiresReference: boolean;
    displayOrder: number;
    isActive: boolean;
    internalComponents?: InternalComponent[];
    metadata?: Record<string, any>;
    createdAt?: string;
    updatedAt?: string;
}

export interface CreateAIFeatureData {
    featureType: string;
    name: string;
    nameVi: string;
    description?: string;
    descriptionVi?: string;
    icon: string;
    requiresReference?: boolean;
    displayOrder?: number;
    isActive?: boolean;
    internalComponents?: InternalComponent[];
    metadata?: Record<string, any>;
}

export type UpdateAIFeatureData = Partial<CreateAIFeatureData>;

export const adminService = new AdminService();
export default adminService;
