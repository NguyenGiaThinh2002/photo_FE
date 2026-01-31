/**
 * useAuth Hook
 * Custom hook để sử dụng auth trong components
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { User } from '@/types';

interface UseAuthOptions {
    required?: boolean;
    redirectTo?: string; // Default to homepage
    redirectIfAuthenticated?: string;
    adminRedirect?: string; // Redirect cho admin
}

export function useAuth(options: UseAuthOptions = {}) {
    const {
        required = false,
        redirectTo = '/', // Redirect to homepage instead of login
        redirectIfAuthenticated,
        adminRedirect = '/admin', // Mặc định admin redirect đến /admin
    } = options;

    const router = useRouter();
    const pathname = usePathname();
    const { data: session, status } = useSession();
    const [isInitialized, setIsInitialized] = useState(false);

    const isLoading = status === 'loading';
    const isAuthenticated = status === 'authenticated' && !!session?.user;

    // Convert NextAuth session to our User type
    const user: User | null = session?.user ? {
        _id: session.user.id,
        email: session.user.email,
        fullName: session.user.name || session.user.email.split('@')[0],
        role: session.user.role,
        plan: session.user.plan,
        isAdmin: session.user.isAdmin,
        isEmailVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        profile: {
            avatar: session.user.image || undefined,
        },
    } as User : null;

    // Initialize
    useEffect(() => {
        if (status !== 'loading') {
            setIsInitialized(true);
        }
    }, [status]);

    // Redirect logic
    useEffect(() => {
        if (!isInitialized || isLoading) return;

        // Redirect if auth required but not authenticated - go to homepage
        if (required && !isAuthenticated) {
            router.push(redirectTo);
            return;
        }

        // Redirect if authenticated but should not be on this page (login/register)
        if (redirectIfAuthenticated && isAuthenticated && session?.user) {
            // Kiểm tra nếu là admin thì redirect đến trang admin
            if (session.user.role === 'admin' || session.user.isAdmin) {
                router.push(adminRedirect);
                return;
            }
            // User thường redirect đến dashboard
            router.push(redirectIfAuthenticated);
            return;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        isInitialized,
        isLoading,
        isAuthenticated,
        required,
        session?.user?.id, // Chỉ theo dõi user id thay vì toàn bộ object
    ]);

    return {
        user,
        isAuthenticated,
        isLoading: isLoading || !isInitialized,
    };
}

export default useAuth;
