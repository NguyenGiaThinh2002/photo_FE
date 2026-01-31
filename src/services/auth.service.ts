/**
 * Auth Service
 * Xử lý authentication API calls
 */

import api from './api';
import {
    LoginCredentials,
    RegisterCredentials,
    AuthResponse,
    RefreshResponse,
} from '@/types';

export const authService = {
    /**
     * Đăng ký tài khoản mới
     */
    async register(credentials: RegisterCredentials): Promise<AuthResponse> {
        const response = await api.post<AuthResponse>('/auth/register', credentials);
        return response.data;
    },

    /**
     * Đăng nhập
     */
    async login(credentials: LoginCredentials): Promise<AuthResponse> {
        const response = await api.post<AuthResponse>('/auth/login', credentials);
        return response.data;
    },

    /**
     * Đăng nhập bằng Google
     */
    async googleLogin(idToken: string, isRegister: boolean = false): Promise<AuthResponse> {
        const response = await api.post<AuthResponse>('/auth/google', { idToken, isRegister });
        return response.data;
    },

    /**
     * Refresh access token
     */
    async refresh(): Promise<RefreshResponse> {
        const response = await api.post<RefreshResponse>('/auth/refresh');
        return response.data;
    },

    /**
     * Đăng xuất
     */
    async logout(): Promise<void> {
        await api.post('/auth/logout');
    },

    /**
     * Đổi password
     */
    async changePassword(currentPassword: string, newPassword: string): Promise<void> {
        await api.post('/auth/change-password', {
            currentPassword,
            newPassword,
        });
    },

    /**
     * Yêu cầu khôi phục mật khẩu
     */
    async forgotPassword(email: string): Promise<void> {
        await api.post('/auth/forgot-password', { email });
    },

    /**
     * Xác thực code khôi phục mật khẩu
     */
    async verifyResetCode(email: string, code: string): Promise<{ token: string }> {
        const response = await api.post<{ success: boolean; data: { token: string } }>('/auth/verify-reset-code', { email, code });
        return response.data.data;
    },

    /**
     * Đặt lại mật khẩu
     */
    async resetPassword(token: string, password: string): Promise<void> {
        await api.post('/auth/reset-password', { token, password });
    },

    /**
     * Gửi mã xác thực email cho đăng ký
     */
    async sendVerificationCode(email: string): Promise<void> {
        await api.post('/auth/send-verification-code', { email });
    },

    /**
     * Xác thực mã code (chỉ kiểm tra, không hoàn tất đăng ký)
     */
    async verifyCode(email: string, code: string): Promise<{ success: boolean; data: { verified: boolean } }> {
        const response = await api.post<{ success: boolean; data: { verified: boolean } }>('/auth/verify-code', { email, code });
        return response.data;
    },

    /**
     * Xác thực mã code cho đăng ký bằng Google
     * Note: This uses the same endpoint as verifyCode, but the backend should handle google_signup type
     */
    async verifyGoogleSignupCode(email: string, code: string): Promise<{ success: boolean; data: { verified: boolean } }> {
        // The backend verify-code endpoint currently only handles 'registration' type
        // For Google signup, we use the same endpoint - backend may need to be updated to handle both types
        const response = await api.post<{ success: boolean; data: { verified: boolean } }>('/auth/verify-code', { email, code });
        return response.data;
    },
};

export default authService;
