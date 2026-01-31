/**
 * Auth Utilities
 */

import { AxiosError } from 'axios';
import { ApiError } from '@/types';

/**
 * Extract error message from API error
 */
export function getErrorMessage(error: unknown): string {
    if (error instanceof AxiosError) {
        const data = error.response?.data as ApiError | undefined;
        if (data?.message) {
            return data.message;
        }
        if (error.message) {
            return error.message;
        }
    }

    if (error instanceof Error) {
        return error.message;
    }

    return 'An unexpected error occurred';
}

/**
 * Extract validation errors from API error
 */
export function getValidationErrors(
    error: unknown
): Record<string, string> | null {
    if (error instanceof AxiosError) {
        const data = error.response?.data as ApiError | undefined;
        if (data?.errors) {
            const errors: Record<string, string> = {};
            data.errors.forEach((err) => {
                errors[err.field] = err.message;
            });
            return errors;
        }
    }
    return null;
}

/**
 * Check if error is unauthorized (401)
 */
export function isUnauthorizedError(error: unknown): boolean {
    if (error instanceof AxiosError) {
        return error.response?.status === 401;
    }
    return false;
}

/**
 * Check if error is forbidden (403)
 */
export function isForbiddenError(error: unknown): boolean {
    if (error instanceof AxiosError) {
        return error.response?.status === 403;
    }
    return false;
}

/**
 * Check if error is rate limited (429)
 */
export function isRateLimitError(error: unknown): boolean {
    if (error instanceof AxiosError) {
        return error.response?.status === 429;
    }
    return false;
}

/**
 * Force logout and redirect to login page
 * Clear all auth data (cookies, session storage) and redirect
 */
export async function forceLogout(errorType?: string): Promise<void> {
    if (typeof window === 'undefined') return;

    // Import dynamically to avoid circular dependencies
    const { clearAllCookies } = await import('@/utils/cookies');
    const { signOut } = await import('next-auth/react');

    try {
        // Xóa toàn bộ cookies khi force logout
        clearAllCookies();

        // Sign out from NextAuth
        await signOut({ redirect: false });
    } catch (error) {
        console.error('Error during force logout:', error);
    }

    // Redirect to homepage instead of login page
    // Get locale from current path
    const pathParts = window.location.pathname.split('/');
    const locale = pathParts[1] && ['vi', 'en'].includes(pathParts[1]) ? pathParts[1] : 'vi';
    window.location.href = `/${locale}`;
}
