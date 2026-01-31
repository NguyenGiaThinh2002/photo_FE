/**
 * API Client with NextAuth Support - Production Ready
 * Axios instance with automatic token refresh
 * Features:
 * - Token caching with smart invalidation
 * - Automatic refresh before expiry (silent refresh)
 * - Exponential backoff for retries
 * - Request queue during refresh
 */

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { signOut, getSession } from 'next-auth/react';
import { clearAllCookies } from '@/utils/cookies';
import { TOKEN_CONFIG } from '@/config/auth.config';

// Base API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Token cache
interface TokenCache {
    accessToken: string | null;
    expiresAt: number;
    lastFetch: number;
    isNull: boolean; // Track if token was explicitly null (no session)
}

let tokenCache: TokenCache = {
    accessToken: null,
    expiresAt: 0,
    lastFetch: 0,
    isNull: false,
};

// Token fetch promise for deduplication
let tokenFetchPromise: Promise<string | null> | null = null;

// Refresh state management
let isRefreshing = false;
let isRedirecting = false;
let refreshSubscribers: ((token: string | null) => void)[] = [];
let refreshRetryCount = 0;

// Minimum time to wait before re-fetching null session (30 seconds)
const NULL_SESSION_CACHE_DURATION = 30000;

// Calculate backoff delay with jitter
const getBackoffDelay = (retryCount: number): number => {
    const baseDelay = 1000; // 1 second
    const maxDelay = 30000; // 30 seconds
    const delay = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay);
    // Add jitter (±25%)
    const jitter = delay * 0.25 * (Math.random() * 2 - 1);
    return delay + jitter;
};

// Check if token is about to expire
const isTokenExpiring = (expiresAt: number): boolean => {
    return Date.now() > expiresAt - TOKEN_CONFIG.refreshBuffer;
};

// Get access token with caching and refresh logic
const getAccessToken = async (): Promise<string | null> => {
    // If already redirecting, don't fetch token
    if (isRedirecting) {
        return null;
    }

    // Return cached token if available and not expiring
    if (tokenCache.accessToken && !isTokenExpiring(tokenCache.expiresAt)) {
        return tokenCache.accessToken;
    }

    // If we already know session is null and it was recently checked, don't re-fetch
    if (tokenCache.isNull && (Date.now() - tokenCache.lastFetch) < NULL_SESSION_CACHE_DURATION) {
        return null;
    }

    // If already fetching, wait for that promise
    if (tokenFetchPromise) {
        return tokenFetchPromise;
    }

    // Only fetch on client side
    if (typeof window === 'undefined') {
        return tokenCache.accessToken;
    }

    // Fetch new token from session
    tokenFetchPromise = (async () => {
        try {
            const session = await getSession() as {
                accessToken?: string;
                accessTokenExpires?: number;
            } | null;

            if (session?.accessToken) {
                tokenCache = {
                    accessToken: session.accessToken,
                    expiresAt: session.accessTokenExpires || Date.now() + TOKEN_CONFIG.accessTokenExpiry,
                    lastFetch: Date.now(),
                    isNull: false,
                };
                return session.accessToken;
            }

            // Cache the null result to prevent continuous fetching
            tokenCache = {
                accessToken: null,
                expiresAt: 0,
                lastFetch: Date.now(),
                isNull: true,
            };
            return null;
        } catch (error) {
            console.error('Failed to get session:', error);
            return tokenCache.accessToken;
        } finally {
            tokenFetchPromise = null;
        }
    })();

    return tokenFetchPromise;
};

// Clear token cache
export const clearTokenCache = () => {
    tokenCache = {
        accessToken: null,
        expiresAt: 0,
        lastFetch: 0,
        isNull: false,
    };
    tokenFetchPromise = null;
    isRefreshing = false;
    isRedirecting = false;
    refreshSubscribers = [];
    refreshRetryCount = 0;
};

// Update token cache
export const updateTokenCache = (token: string | null, expiresAt?: number) => {
    tokenCache = {
        accessToken: token,
        expiresAt: expiresAt || Date.now() + TOKEN_CONFIG.accessTokenExpiry,
        lastFetch: Date.now(),
        isNull: token === null,
    };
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

// Refresh access token with exponential backoff
const refreshAccessToken = async (): Promise<string | null> => {
    try {
        const response = await axios.post(
            `${API_URL}/api/auth/refresh`,
            {},
            {
                withCredentials: true,
                timeout: 10000, // 10 second timeout
            }
        );

        if (response.data?.success && response.data?.data?.accessToken) {
            const newToken = response.data.data.accessToken;
            updateTokenCache(newToken);
            refreshRetryCount = 0; // Reset retry count on success
            return newToken;
        }
        return null;
    } catch (error) {
        console.error('Failed to refresh token:', error);
        return null;
    }
};

// Handle sign out with cleanup - redirect to homepage instead of login
const handleSignOut = async () => {
    // Prevent multiple redirects
    if (isRedirecting) return;
    isRedirecting = true;

    // Reset all state flags immediately
    isRefreshing = false;
    refreshRetryCount = 0;
    refreshSubscribers = [];

    // Clear all auth data including ALL cookies
    clearTokenCache();
    clearAllCookies();

    if (typeof window !== 'undefined') {
        try {
            await signOut({ redirect: false });
        } catch (e) {
            console.error('Error signing out:', e);
        }

        // Redirect to homepage instead of login page
        // Get locale from current path (e.g., /en/dashboard -> en)
        const pathParts = window.location.pathname.split('/');
        const locale = pathParts[1] && ['vi', 'en'].includes(pathParts[1]) ? pathParts[1] : 'vi';
        window.location.href = `/${locale}`;
    }
};

// Create axios instance
const apiClient = axios.create({
    baseURL: `${API_URL}/api`,
    timeout: 600000, // 10 minutes for AI image processing
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor - add access token and handle proactive refresh
apiClient.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
        // If already redirecting, abort the request
        if (isRedirecting) {
            const controller = new AbortController();
            config.signal = controller.signal;
            controller.abort('Session expired, redirecting to homepage');
            return config;
        }

        // Skip auth for certain endpoints
        const skipAuthPaths = ['/auth/login', '/auth/register', '/auth/google', '/auth/refresh'];
        if (skipAuthPaths.some(path => config.url?.includes(path))) {
            return config;
        }

        // Get token (may trigger proactive refresh if expiring)
        const accessToken = await getAccessToken();

        if (accessToken && config.headers) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - handle 401 with refresh retry
apiClient.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        // Request was aborted (e.g., during redirect)
        if (axios.isCancel(error)) {
            return Promise.reject(error);
        }

        const originalRequest = error.config as InternalAxiosRequestConfig & {
            _retry?: boolean;
            _retryCount?: number;
        };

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
            // Skip refresh for auth endpoints
            if (
                originalRequest.url?.includes('/auth/login') ||
                originalRequest.url?.includes('/auth/register') ||
                originalRequest.url?.includes('/auth/refresh')
            ) {
                return Promise.reject(error);
            }

            // Mark as retried
            originalRequest._retry = true;
            originalRequest._retryCount = (originalRequest._retryCount || 0) + 1;

            // If already refreshing, wait for new token
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    subscribeTokenRefresh((token: string | null) => {
                        if (token) {
                            originalRequest.headers.Authorization = `Bearer ${token}`;
                            resolve(apiClient(originalRequest));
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
                    return apiClient(originalRequest);
                }

                // Refresh failed
                throw new Error('Token refresh failed');
            } catch (refreshError) {
                isRefreshing = false;
                onTokenRefreshed(null);
                await handleSignOut();
                return Promise.reject(error);
            }
        }

        // 429 Too Many Requests - implement retry with backoff
        if (error.response.status === 429) {
            const retryAfter = error.response.headers['retry-after'];
            const delay = retryAfter ? parseInt(retryAfter) * 1000 : 5000;

            console.error(`Rate limit exceeded. Retrying after ${delay}ms`);

            await new Promise(resolve => setTimeout(resolve, delay));
            return apiClient(originalRequest);
        }

        return Promise.reject(error);
    }
);

export default apiClient;
