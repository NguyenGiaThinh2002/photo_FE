/**
 * API Client Configuration - Production Ready
 * Axios instance với interceptors cho auth và error handling
 * Features:
 * - Session caching with smart invalidation
 * - Automatic token refresh with retry queue
 * - Rate limiting handling with exponential backoff
 */

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { getSession, signOut } from 'next-auth/react';
import { clearAllCookies } from '@/utils/cookies';
import { TOKEN_CONFIG } from '@/config/auth.config';

// Base API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// State management
let isRedirecting = false;
let isRefreshing = false;
let refreshSubscribers: ((token: string | null) => void)[] = [];
let refreshRetryCount = 0;

// Session cache
interface SessionCache {
    session: any;
    fetchedAt: number;
    promise: Promise<any> | null;
    isNull: boolean; // Track if session was explicitly null
}

let sessionCache: SessionCache = {
    session: null,
    fetchedAt: 0,
    promise: null,
    isNull: false,
};

const CACHE_DURATION = 5000; // 5 seconds
const NULL_SESSION_CACHE_DURATION = 30000; // 30 seconds for null session

// Get cached session
const getCachedSession = async () => {
    if (isRedirecting) return null;

    const now = Date.now();

    // If already fetching, wait for it
    if (sessionCache.promise) {
        return sessionCache.promise;
    }

    // If cached session and still valid
    if (sessionCache.session && (now - sessionCache.fetchedAt) < CACHE_DURATION) {
        return sessionCache.session;
    }

    // If we already know session is null and it was recently checked, don't re-fetch
    if (sessionCache.isNull && (now - sessionCache.fetchedAt) < NULL_SESSION_CACHE_DURATION) {
        return null;
    }

    // Fetch new session
    sessionCache.promise = getSession();
    try {
        sessionCache.session = await sessionCache.promise;
        sessionCache.fetchedAt = now;
        sessionCache.isNull = sessionCache.session === null;
    } finally {
        sessionCache.promise = null;
    }

    return sessionCache.session;
};

// Clear session cache
export const clearSessionCache = () => {
    sessionCache = {
        session: null,
        fetchedAt: 0,
        promise: null,
        isNull: false,
    };
    isRedirecting = false;
    isRefreshing = false;
    refreshSubscribers = [];
    refreshRetryCount = 0;
};

// Subscribe to token refresh
const subscribeTokenRefresh = (callback: (token: string | null) => void) => {
    refreshSubscribers.push(callback);
};

// Notify all subscribers
const onTokenRefreshed = (token: string | null) => {
    refreshSubscribers.forEach((callback) => callback(token));
    refreshSubscribers = [];
};

// Calculate backoff delay
const getBackoffDelay = (retryCount: number): number => {
    const baseDelay = 1000;
    const maxDelay = 30000;
    const delay = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay);
    const jitter = delay * 0.25 * (Math.random() * 2 - 1);
    return delay + jitter;
};

// Refresh token function
const refreshAccessToken = async (): Promise<string | null> => {
    try {
        const response = await axios.post(
            `${API_URL}/api/auth/refresh`,
            {},
            {
                withCredentials: true,
                timeout: 10000,
            }
        );

        if (response.data?.success && response.data?.data?.accessToken) {
            const newToken = response.data.data.accessToken;

            // Update cached session
            if (sessionCache.session) {
                sessionCache.session.accessToken = newToken;
                sessionCache.fetchedAt = Date.now();
            }

            refreshRetryCount = 0;
            return newToken;
        }
        return null;
    } catch (error) {
        console.error('Failed to refresh token:', error);
        return null;
    }
};

// Handle sign out - redirect to homepage instead of login
const handleSignOut = async () => {
    // Prevent multiple redirects
    if (isRedirecting) return;
    isRedirecting = true;

    // Reset all state flags immediately
    isRefreshing = false;
    refreshRetryCount = 0;
    refreshSubscribers = [];

    // Clear session cache and cookies
    clearSessionCache();
    clearAllCookies();

    if (typeof window !== 'undefined') {
        try {
            await signOut({ redirect: false });
        } catch (e) {
            console.error('Error signing out:', e);
        }

        // Redirect to homepage instead of login page
        const pathParts = window.location.pathname.split('/');
        const locale = pathParts[1] && ['vi', 'en'].includes(pathParts[1]) ? pathParts[1] : 'vi';
        window.location.href = `/${locale}`;
    }
};

// Create axios instance
const api = axios.create({
    baseURL: `${API_URL}/api`,
    timeout: 600000, // 10 minutes for AI image processing
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor - add access token
api.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
        if (isRedirecting) {
            const controller = new AbortController();
            config.signal = controller.signal;
            controller.abort();
            return config;
        }

        try {
            const session = await getCachedSession();
            const accessToken = session?.accessToken;

            if (accessToken && config.headers) {
                config.headers.Authorization = `Bearer ${accessToken}`;
            }
        } catch (error) {
            console.error('Error getting session:', error);
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - handle errors with refresh
api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & {
            _retry?: boolean;
        };

        // Request was aborted
        if (axios.isCancel(error)) {
            return Promise.reject(error);
        }

        // No config or no response
        if (!originalRequest || !error.response) {
            return Promise.reject(error);
        }

        // If already redirecting, don't try to refresh
        if (isRedirecting) {
            return Promise.reject(error);
        }

        // 401 Unauthorized - try refresh token
        if (error.response.status === 401 && !originalRequest._retry) {
            // Skip refresh for auth endpoints (public routes that don't need token)
            const publicAuthEndpoints = [
                '/auth/login',
                '/auth/register',
                '/auth/refresh',
                '/auth/send-verification-code',
                '/auth/verify-code',
                '/auth/complete-registration',
                '/auth/forgot-password',
                '/auth/verify-reset-code',
                '/auth/reset-password',
                '/auth/google',
                '/auth/google/send-verification-code',
                '/auth/google/verify-code',
                '/auth/google/complete-signup',
            ];

            const isPublicAuthEndpoint = publicAuthEndpoints.some(
                endpoint => originalRequest.url?.includes(endpoint)
            );

            if (isPublicAuthEndpoint) {
                return Promise.reject(error);
            }

            originalRequest._retry = true;

            // If already refreshing, wait for new token
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    subscribeTokenRefresh((token: string | null) => {
                        if (token) {
                            originalRequest.headers.Authorization = `Bearer ${token}`;
                            resolve(api(originalRequest));
                        } else {
                            reject(error);
                        }
                    });
                });
            }

            // Check retry limit
            if (refreshRetryCount >= TOKEN_CONFIG.maxRefreshRetries) {
                await handleSignOut();
                return Promise.reject(error);
            }

            isRefreshing = true;
            refreshRetryCount++;

            try {
                // Wait with backoff before retrying
                if (refreshRetryCount > 1) {
                    await new Promise(resolve =>
                        setTimeout(resolve, getBackoffDelay(refreshRetryCount - 1))
                    );
                }

                const newToken = await refreshAccessToken();

                if (newToken) {
                    isRefreshing = false;
                    onTokenRefreshed(newToken);
                    originalRequest.headers.Authorization = `Bearer ${newToken}`;
                    return api(originalRequest);
                }

                throw new Error('Token refresh failed');
            } catch (refreshError) {
                isRefreshing = false;
                onTokenRefreshed(null);
                await handleSignOut();
                return Promise.reject(error);
            }
        }

        // 403 Forbidden
        if (error.response.status === 403) {
            console.error('Access forbidden');
        }

        // 429 Too Many Requests - retry with backoff
        if (error.response.status === 429) {
            const retryAfter = error.response.headers['retry-after'];
            const delay = retryAfter ? parseInt(retryAfter) * 1000 : 5000;
            console.error(`Rate limit exceeded. Retrying after ${delay}ms`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return api(originalRequest);
        }

        return Promise.reject(error);
    }
);

export default api;
