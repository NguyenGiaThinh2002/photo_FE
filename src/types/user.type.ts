/**
 * User Types
 */

export type UserPlan = 'free' | 'basic' | 'pro' | 'premium' | 'enterprise';
export type UserRole = 'user' | 'admin';

export interface PlanFeatures {
    support: 'community' | 'email' | 'priority' | 'dedicated';
    apiAccess: boolean;
    premiumModels: boolean;
    hdDownload: boolean;
    noWatermark: boolean;
    priorityQueue: boolean;
}

export interface User {
    _id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
    role: UserRole;
    plan: UserPlan;
    // Gói có quyền cao nhất (khi user mua nhiều gói)
    effectivePlan?: UserPlan;
    // Features của gói có quyền cao nhất
    effectiveFeatures?: PlanFeatures;
    // Các model AI được phép sử dụng
    allowedModels?: string[];
    isAdmin?: boolean;
    isEmailVerified: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    accessToken: string | null;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterCredentials {
    email: string;
    password: string;
}

export interface AuthResponse {
    success: boolean;
    message?: string;
    data: {
        user: User;
        accessToken: string;
    };
}

export interface RefreshResponse {
    success: boolean;
    data: {
        accessToken: string;
    };
}
