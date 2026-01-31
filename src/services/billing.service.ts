/**
 * Billing Service
 * Xử lý billing API calls
 */

import api from './api';
import { CheckoutRequest, CheckoutResponse, Plan, Subscription, ApiResponse } from '@/types';

// API URL for public endpoints (no auth required)
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Response types for billing service
interface PlansResponse {
    success: boolean;
    data?: {
        plans: Plan[];
    };
    plans?: Plan[];  // Support both formats
}

interface SubscriptionResponse {
    success: boolean;
    data?: {
        subscription: Subscription | null;
    };
    subscription?: Subscription | null;  // Support both formats
}

interface PortalResponse {
    success: boolean;
    url: string;
}

interface Invoice {
    id: string;
    number: string;
    amount: number;
    currency: string;
    status: string;
    description: string;
    createdAt: string;
    paidAt: string | null;
    invoicePdf: string | null;
    hostedUrl: string | null;
}

interface InvoicesResponse {
    success: boolean;
    data: {
        invoices: Invoice[];
    };
}

interface UsageData {
    plan: string;
    tokens: {
        used: number;
        limit: number;
        percentage: number;
    };
    images: {
        used: number;
        limit: number;
        percentage: number;
    };
    videos: {
        used: number;
        limit: number;
        percentage: number;
    };
    chatRequests: {
        used: number;
        limit: number;
        percentage: number;
        isUnlimited: boolean;
    };
    resetDate: string | null;
}

interface UsageResponse {
    success: boolean;
    data: {
        usage: UsageData;
    };
}

// Cache configuration
const CACHE_DURATION = 30000; // 30 seconds
const cache: {
    subscription: {
        data: SubscriptionResponse | null;
        timestamp: number;
    };
    plans: {
        data: PlansResponse | null;
        timestamp: number;
    };
} = {
    subscription: { data: null, timestamp: 0 },
    plans: { data: null, timestamp: 0 },
};

// Pending requests to prevent duplicate calls
const pendingRequests: {
    subscription: Promise<SubscriptionResponse> | null;
    plans: Promise<PlansResponse> | null;
} = {
    subscription: null,
    plans: null,
};

export const billingService = {
    /**
     * Lấy danh sách plans với caching - PUBLIC endpoint (no auth required)
     */
    async getPlans(): Promise<PlansResponse> {
        const now = Date.now();

        // Return cached data if still valid
        if (cache.plans.data && (now - cache.plans.timestamp) < CACHE_DURATION) {
            return cache.plans.data;
        }

        // Return pending request if exists
        if (pendingRequests.plans) {
            return pendingRequests.plans;
        }

        // Create new request using fetch directly (no auth required for public plans)
        pendingRequests.plans = fetch(`${API_URL}/api/billing/plans`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error(`Failed to fetch plans: ${response.status}`);
                }
                const data = await response.json() as PlansResponse;
                cache.plans = { data, timestamp: Date.now() };
                pendingRequests.plans = null;
                return data;
            })
            .catch(error => {
                pendingRequests.plans = null;
                // Cache empty result to prevent retry loop
                cache.plans = {
                    data: { success: false, plans: [] },
                    timestamp: Date.now()
                };
                console.error('Failed to fetch plans:', error);
                throw error;
            });

        return pendingRequests.plans;
    },

    /**
     * Tạo checkout session (PayOS payment link)
     */
    async createCheckout(data: CheckoutRequest): Promise<CheckoutResponse> {
        const response = await api.post<CheckoutResponse>('/billing/checkout', data);
        return response.data;
    },

    /**
     * Lấy thông tin subscription với caching
     */
    async getSubscription(): Promise<SubscriptionResponse> {
        const now = Date.now();

        // Return cached data if still valid
        if (cache.subscription.data && (now - cache.subscription.timestamp) < CACHE_DURATION) {
            return cache.subscription.data;
        }

        // Return pending request if exists
        if (pendingRequests.subscription) {
            return pendingRequests.subscription;
        }

        // Create new request
        pendingRequests.subscription = api.get<SubscriptionResponse>('/billing/subscription')
            .then(response => {
                cache.subscription = { data: response.data, timestamp: Date.now() };
                pendingRequests.subscription = null;
                return response.data;
            })
            .catch(error => {
                pendingRequests.subscription = null;
                throw error;
            });

        return pendingRequests.subscription;
    },

    /**
     * Clear subscription cache (call this after subscription changes)
     */
    clearSubscriptionCache() {
        cache.subscription = { data: null, timestamp: 0 };
        pendingRequests.subscription = null;
    },

    /**
     * Clear plans cache
     */
    clearPlansCache() {
        cache.plans = { data: null, timestamp: 0 };
        pendingRequests.plans = null;
    },

    /**
     * Cancel subscription
     */
    async cancelSubscription(immediately: boolean = false): Promise<ApiResponse<{
        subscription: Subscription;
        message: string;
    }>> {
        const response = await api.post('/billing/cancel', { immediately });
        return response.data;
    },

    /**
     * Lấy lịch sử hóa đơn (PayOS payments)
     */
    async getInvoices(limit: number = 10): Promise<InvoicesResponse> {
        const response = await api.get<InvoicesResponse>(`/billing/invoices?limit=${limit}`);
        return response.data;
    },

    /**
     * Lấy thông tin usage
     */
    async getUsageInfo(): Promise<UsageResponse> {
        const response = await api.get<UsageResponse>('/billing/usage');
        return response.data;
    },

    /**
     * Lấy thông tin payment từ PayOS
     */
    async getPaymentInfo(orderCode: number): Promise<ApiResponse<any>> {
        const response = await api.get(`/billing/payment/${orderCode}`);
        return response.data;
    },

    /**
     * Cancel payment link
     */
    async cancelPayment(orderCode: number, reason?: string): Promise<ApiResponse<any>> {
        const response = await api.post(`/billing/cancel-payment/${orderCode}`, { reason });
        return response.data;
    },
};

export default billingService;
