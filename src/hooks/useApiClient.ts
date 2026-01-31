/**
 * useApiClient Hook
 * Hook để tạo authenticated API client với access token từ NextAuth
 */

'use client';

import { useSession } from '@/hooks/useSession';
import { useMemo } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface FetchOptions extends RequestInit {
    skipAuth?: boolean;
}

export function useApiClient() {
    const { accessToken, isAuthenticated } = useSession();

    const apiClient = useMemo(() => {
        const request = async <T = unknown>(
            endpoint: string,
            options: FetchOptions = {}
        ): Promise<T> => {
            const { skipAuth = false, headers: customHeaders, ...rest } = options;

            const headers: HeadersInit = {
                'Content-Type': 'application/json',
                ...customHeaders,
            };

            // Add authorization header if authenticated
            if (!skipAuth && accessToken) {
                (headers as Record<string, string>)['Authorization'] = `Bearer ${accessToken}`;
            }

            const response = await fetch(`${API_URL}${endpoint}`, {
                headers,
                ...rest,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Request failed');
            }

            return data;
        };

        return {
            get: <T = unknown>(endpoint: string, options?: FetchOptions) =>
                request<T>(endpoint, { ...options, method: 'GET' }),

            post: <T = unknown>(endpoint: string, body?: unknown, options?: FetchOptions) =>
                request<T>(endpoint, {
                    ...options,
                    method: 'POST',
                    body: body ? JSON.stringify(body) : undefined,
                }),

            put: <T = unknown>(endpoint: string, body?: unknown, options?: FetchOptions) =>
                request<T>(endpoint, {
                    ...options,
                    method: 'PUT',
                    body: body ? JSON.stringify(body) : undefined,
                }),

            patch: <T = unknown>(endpoint: string, body?: unknown, options?: FetchOptions) =>
                request<T>(endpoint, {
                    ...options,
                    method: 'PATCH',
                    body: body ? JSON.stringify(body) : undefined,
                }),

            delete: <T = unknown>(endpoint: string, options?: FetchOptions) =>
                request<T>(endpoint, { ...options, method: 'DELETE' }),
        };
    }, [accessToken]);

    return {
        ...apiClient,
        isAuthenticated,
        accessToken,
    };
}

export default useApiClient;
