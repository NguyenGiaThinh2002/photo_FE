/**
 * Auth Actions
 * Server actions cho authentication
 */

'use server';

import { signIn, signOut } from '@/auth';
import { AuthError } from 'next-auth';
import { cookies } from 'next/headers';

// Cookie names - should match frontend/src/utils/cookies.ts
const COOKIE_NAMES = {
    ACCESS_TOKEN: 'at_secure',
    REFRESH_TOKEN: 'rt_secure',
};

/**
 * Clear all auth cookies (server-side)
 */
async function clearServerAuthCookies() {
    const cookieStore = await cookies();

    // Delete auth cookies
    cookieStore.delete(COOKIE_NAMES.ACCESS_TOKEN);
    cookieStore.delete(COOKIE_NAMES.REFRESH_TOKEN);

    // Also delete NextAuth session cookies
    cookieStore.delete('next-auth.session-token');
    cookieStore.delete('__Secure-next-auth.session-token');
    cookieStore.delete('next-auth.callback-url');
    cookieStore.delete('next-auth.csrf-token');
}

/**
 * Đăng nhập bằng email/password
 */
export async function loginWithCredentials(
    email: string,
    password: string,
    redirectTo?: string
) {
    try {
        await signIn('credentials', {
            email,
            password,
            redirectTo: redirectTo || '/dashboard',
        });
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case 'CredentialsSignin':
                    return { error: 'Email hoặc mật khẩu không đúng' };
                default:
                    return { error: 'Đã xảy ra lỗi. Vui lòng thử lại' };
            }
        }
        throw error;
    }
}

/**
 * Đăng nhập bằng Google
 */
export async function loginWithGoogle(redirectTo?: string) {
    await signIn('google', {
        redirectTo: redirectTo || '/dashboard',
    });
}

/**
 * Đăng xuất - redirect to homepage
 */
export async function logout() {
    // Clear all auth cookies first
    await clearServerAuthCookies();

    await signOut({
        redirectTo: '/',
    });
}

/**
 * Đăng ký tài khoản mới
 */
export async function registerUser(email: string, password: string) {
    try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

        const response = await fetch(`${API_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok) {
            return { error: data.message || 'Đăng ký thất bại' };
        }

        // Auto login after register
        await signIn('credentials', {
            email,
            password,
            redirectTo: '/dashboard',
        });

        return { success: true };
    } catch (error) {
        console.error('Register error:', error);
        return { error: 'Đã xảy ra lỗi. Vui lòng thử lại' };
    }
}
