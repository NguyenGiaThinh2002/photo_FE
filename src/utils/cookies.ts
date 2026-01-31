/**
 * Cookie Utility
 * Quản lý cookies với mã hóa
 */

import { encrypt, decrypt } from './crypto';

// Cookie options
const COOKIE_OPTIONS = {
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
};

// Cookie expiry times
const ACCESS_TOKEN_EXPIRY = 15 * 60 * 1000; // 15 minutes
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days

// Cookie names
export const COOKIE_NAMES = {
    ACCESS_TOKEN: 'at_secure',
    REFRESH_TOKEN: 'rt_secure',
};

/**
 * Set a cookie với mã hóa
 */
export function setCookie(name: string, value: string, expiresIn?: number): void {
    if (typeof document === 'undefined') return;

    const encryptedValue = encrypt(value);
    const expires = expiresIn
        ? new Date(Date.now() + expiresIn).toUTCString()
        : '';

    let cookieStr = `${name}=${encodeURIComponent(encryptedValue)}; path=${COOKIE_OPTIONS.path}; SameSite=${COOKIE_OPTIONS.sameSite}`;

    if (expires) {
        cookieStr += `; expires=${expires}`;
    }

    if (COOKIE_OPTIONS.secure) {
        cookieStr += '; Secure';
    }

    document.cookie = cookieStr;
}

/**
 * Get a cookie và giải mã
 */
export function getCookie(name: string): string | null {
    if (typeof document === 'undefined') return null;

    const cookies = document.cookie.split(';');

    for (const cookie of cookies) {
        const [cookieName, cookieValue] = cookie.trim().split('=');
        if (cookieName === name && cookieValue) {
            try {
                const decodedValue = decodeURIComponent(cookieValue);
                return decrypt(decodedValue);
            } catch {
                return null;
            }
        }
    }

    return null;
}

/**
 * Delete a cookie
 */
export function deleteCookie(name: string): void {
    if (typeof document === 'undefined') return;

    document.cookie = `${name}=; path=${COOKIE_OPTIONS.path}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

/**
 * Set access token với mã hóa vào cookie
 */
export function setAccessToken(token: string): void {
    setCookie(COOKIE_NAMES.ACCESS_TOKEN, token, ACCESS_TOKEN_EXPIRY);
}

/**
 * Get access token từ cookie và giải mã
 */
export function getAccessToken(): string | null {
    return getCookie(COOKIE_NAMES.ACCESS_TOKEN);
}

/**
 * Delete access token
 */
export function deleteAccessToken(): void {
    deleteCookie(COOKIE_NAMES.ACCESS_TOKEN);
}

/**
 * Set refresh token với mã hóa vào cookie
 */
export function setRefreshToken(token: string): void {
    setCookie(COOKIE_NAMES.REFRESH_TOKEN, token, REFRESH_TOKEN_EXPIRY);
}

/**
 * Get refresh token từ cookie và giải mã
 */
export function getRefreshToken(): string | null {
    return getCookie(COOKIE_NAMES.REFRESH_TOKEN);
}

/**
 * Delete refresh token
 */
export function deleteRefreshToken(): void {
    deleteCookie(COOKIE_NAMES.REFRESH_TOKEN);
}

/**
 * Clear all auth cookies
 */
export function clearAuthCookies(): void {
    deleteAccessToken();
    deleteRefreshToken();

    // Also try to delete NextAuth cookies (client-side)
    if (typeof document !== 'undefined') {
        const cookieNames = [
            'next-auth.session-token',
            '__Secure-next-auth.session-token',
            'next-auth.callback-url',
            'next-auth.csrf-token',
        ];

        cookieNames.forEach(name => {
            document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
            // Also try with domain
            document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; domain=${window.location.hostname}`;
        });
    }
}

/**
 * Clear ALL cookies in the browser (for logout and session expiry)
 * This ensures complete cleanup of all authentication data
 */
export function clearAllCookies(): void {
    if (typeof document === 'undefined') return;

    // Get all cookies
    const cookies = document.cookie.split(';');

    // Delete each cookie
    for (const cookie of cookies) {
        const cookieName = cookie.split('=')[0].trim();
        if (!cookieName) continue;

        // Delete with various path/domain combinations to ensure cleanup
        const paths = ['/', ''];
        const domains = ['', window.location.hostname, `.${window.location.hostname}`];

        for (const path of paths) {
            for (const domain of domains) {
                let cookieStr = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
                if (path) cookieStr += `; path=${path}`;
                if (domain) cookieStr += `; domain=${domain}`;
                document.cookie = cookieStr;
            }
        }
    }

    // Also clear localStorage and sessionStorage for complete cleanup
    try {
        localStorage.clear();
        sessionStorage.clear();
    } catch (e) {
        console.error('Error clearing storage:', e);
    }
}

/**
 * Check if user has valid tokens
 */
export function hasAuthTokens(): boolean {
    return !!getAccessToken();
}
