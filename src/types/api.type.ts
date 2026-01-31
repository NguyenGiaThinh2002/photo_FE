/**
 * API Types
 */

// Generic API Response
export interface ApiResponse<T = unknown> {
    success: boolean;
    message?: string;
    data: T;
}

// Error Response
export interface ApiError {
    success: false;
    message: string;
    errors?: Array<{
        field: string;
        message: string;
    }>;
}

// Pagination
export interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedResponse<T> {
    success: boolean;
    data: {
        items: T[];
        pagination: Pagination;
    };
}

// Image Generation
export interface ImageConfig {
    width?: number;
    height?: number;
    style?: string;
    size?: string;
}

export interface ImageRequest {
    prompt: string;
    negativePrompt?: string;
    style?: string;
    size?: string;
    model?: string; // AI model to use (gemini-2.5-flash-image, gemini-3-pro-image-preview)
    config?: ImageConfig;
}

export interface GeneratedImage {
    _id: string;
    userId: string;
    prompt: string;
    negativePrompt?: string;
    config: ImageConfig;
    style?: string;
    size?: string;
    url: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    resultUrl?: string;
    thumbnailUrl?: string;
    rating?: number;
    isPublic: boolean;
    tags: string[];
    isSaved?: boolean;
    savedAt?: string;
    expiresAt?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ImageResponse extends GeneratedImage { }

// Video Generation
export interface VideoConfig {
    width?: number;
    height?: number;
    duration?: number;
    fps?: number;
    style?: string;
    resolution?: string;
}

export interface VideoRequest {
    prompt: string;
    negativePrompt?: string;
    resolution?: string;
    duration?: number;
    config?: VideoConfig;
}

export interface GeneratedVideo {
    _id: string;
    userId: string;
    prompt: string;
    negativePrompt?: string;
    config: VideoConfig;
    resolution?: string;
    duration?: number;
    url?: string;
    status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
    resultUrl?: string;
    thumbnailUrl?: string;
    progress: number;
    rating?: number;
    isPublic: boolean;
    tags: string[];
    createdAt: string;
    updatedAt: string;
}

export interface VideoResponse extends GeneratedVideo { }

// History
export interface HistoryItem {
    _id: string;
    type: 'chat' | 'image' | 'video';
    title?: string;
    prompt?: string;
    status: string;
    createdAt: string;
}

// Billing
export interface Plan {
    _id: string;
    id?: string;
    slug: string;  // Plan slug: free, pro, basic, premium
    name: string;
    nameEn?: string;  // English name
    description?: string;
    descriptionEn?: string;  // English description
    price?: number;
    priceMonthly?: number;
    pricing?: {
        monthly: number;
        yearly: number;
        currency: string;
    };
    features: string[];
    displayFeatures?: Array<{ text: string; included?: boolean } | string>;
    displayFeaturesEn?: Array<{ text: string; included?: boolean } | string>;  // English features
    limits: {
        images: number;
        videos: number;
        chatRequests: number;
    };
    isActive?: boolean;
    isPopular?: boolean;
    sortOrder?: number;
    tier?: string;  // free, basic, pro, premium
    durationDays?: number;  // Plan validity period in days
    durationMonths?: number;  // 0, 1, 3, 6, 12 months
    totalCredits?: number;
    creditsPerMonth?: number;
    theme?: {
        color?: string;
        gradient?: {
            from?: string;
            to?: string;
        };
    };
}

export interface Subscription {
    _id: string;
    plan: string;
    status: 'active' | 'canceled' | 'cancelled' | 'past_due' | 'incomplete';
    currentPeriodStart: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
    billingPeriod?: 'monthly' | 'yearly' | 'none';
    // Thông tin hạn sử dụng gói
    planStartedAt?: string;
    planExpiresAt?: string;
    planDaysRemaining?: number | null;
    isPlanExpired?: boolean;
    planDetails?: {
        name: string;
        description?: string;
        limits?: any;
        pricing?: any;
        features?: any;
        durationDays?: number;
    };
}

export interface CheckoutRequest {
    plan: string;  // Plan slug: pro, basic, premium
    billingPeriod?: 'monthly' | 'yearly';
}

export interface CheckoutResponse {
    success: boolean;
    data?: {
        checkoutUrl: string;
        paymentUrl: string;
        orderCode: number;
        qrCode?: string;
    };
}