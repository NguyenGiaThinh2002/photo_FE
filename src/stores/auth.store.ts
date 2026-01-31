/**
 * Auth Store - Zustand
 * Quản lý auth state toàn cục
 * Sử dụng cookie với mã hóa để lưu tokens
 */

import { create } from 'zustand';
import { User, LoginCredentials, RegisterCredentials } from '@/types';
import { authService } from '@/services/auth.service';
import { userService } from '@/services/user.service';
import {
    setAccessToken as saveAccessToken,
    getAccessToken as loadAccessToken,
    clearAllCookies,
} from '@/utils/cookies';

interface AuthState {
    // State
    user: User | null;
    accessToken: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    isInitialized: boolean;

    // Actions
    setUser: (user: User | null) => void;
    setAccessToken: (token: string | null) => void;
    setLoading: (loading: boolean) => void;

    // Auth actions
    login: (credentials: LoginCredentials) => Promise<User>;
    googleLogin: (idToken: string) => Promise<User>;
    register: (credentials: RegisterCredentials) => Promise<void>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
    initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
    (set, get) => ({
        // Initial state
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isLoading: false,
        isInitialized: false,

        // Setters
        setUser: (user) =>
            set({
                user,
                isAuthenticated: !!user,
            }),

        setAccessToken: (accessToken) => {
            // Lưu vào cookie với mã hóa
            if (accessToken) {
                saveAccessToken(accessToken);
            } else {
                clearAllCookies();
            }
            set({ accessToken });
        },

        setLoading: (isLoading) =>
            set({ isLoading }),

        // Login
        login: async (credentials) => {
            set({ isLoading: true });
            try {
                const response = await authService.login(credentials);
                const token = response.data.accessToken;

                // Lưu token vào cookie với mã hóa
                saveAccessToken(token);

                set({
                    user: response.data.user,
                    accessToken: token,
                    isAuthenticated: true,
                    isLoading: false,
                });
                return response.data.user;
            } catch (error) {
                set({ isLoading: false });
                throw error;
            }
        },

        // Google Login
        googleLogin: async (idToken) => {
            set({ isLoading: true });
            try {
                const response = await authService.googleLogin(idToken);
                const token = response.data.accessToken;

                // Lưu token vào cookie với mã hóa
                saveAccessToken(token);

                set({
                    user: response.data.user,
                    accessToken: token,
                    isAuthenticated: true,
                    isLoading: false,
                });
                return response.data.user;
            } catch (error) {
                set({ isLoading: false });
                throw error;
            }
        },

        // Register
        register: async (credentials) => {
            set({ isLoading: true });
            try {
                const response = await authService.register(credentials);
                const token = response.data.accessToken;

                // Lưu token vào cookie với mã hóa
                saveAccessToken(token);

                set({
                    user: response.data.user,
                    accessToken: token,
                    isAuthenticated: true,
                    isLoading: false,
                });
            } catch (error) {
                set({ isLoading: false });
                throw error;
            }
        },

        // Logout
        logout: async () => {
            try {
                await authService.logout();
            } catch (error) {
                console.error('Logout error:', error);
            } finally {
                // Xóa toàn bộ cookies khi đăng xuất
                clearAllCookies();

                set({
                    user: null,
                    accessToken: null,
                    isAuthenticated: false,
                });

                // Redirect to homepage instead of login page
                if (typeof window !== 'undefined') {
                    const pathParts = window.location.pathname.split('/');
                    const locale = pathParts[1] && ['vi', 'en'].includes(pathParts[1]) ? pathParts[1] : 'vi';
                    window.location.href = `/${locale}`;
                }
            }
        },

        // Refresh user data
        refreshUser: async () => {
            const { isAuthenticated } = get();
            if (!isAuthenticated) return;

            try {
                const user = await userService.getMe();
                set({ user });
            } catch (error) {
                console.error('Failed to refresh user:', error);
            }
        },

        // Initialize auth state (check if user is logged in)
        initialize: async () => {
            // Đọc token từ cookie đã mã hóa
            const storedToken = loadAccessToken();

            if (!storedToken) {
                set({ isInitialized: true });
                return;
            }

            set({ isLoading: true, accessToken: storedToken });

            try {
                // Try to get user info
                const user = await userService.getMe();
                set({
                    user,
                    isAuthenticated: true,
                    isLoading: false,
                    isInitialized: true,
                });
            } catch (error) {
                // Token invalid - try refresh
                try {
                    const refreshResponse = await authService.refresh();
                    const newToken = refreshResponse.data.accessToken;

                    // Lưu token mới vào cookie
                    saveAccessToken(newToken);
                    set({ accessToken: newToken });

                    const user = await userService.getMe();
                    set({
                        user,
                        isAuthenticated: true,
                        isLoading: false,
                        isInitialized: true,
                    });
                } catch (refreshError) {
                    // Refresh failed - xóa toàn bộ cookies
                    clearAllCookies();

                    set({
                        user: null,
                        accessToken: null,
                        isAuthenticated: false,
                        isLoading: false,
                        isInitialized: true,
                    });

                    // Redirect to homepage instead of login page
                    if (typeof window !== 'undefined') {
                        const pathParts = window.location.pathname.split('/');
                        const locale = pathParts[1] && ['vi', 'en'].includes(pathParts[1]) ? pathParts[1] : 'vi';
                        window.location.href = `/${locale}`;
                    }
                }
            }
        },
    })
);

export default useAuthStore;
