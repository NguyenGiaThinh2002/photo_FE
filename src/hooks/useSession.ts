/**
 * useSession Hook
 * Custom hook để sử dụng session trong client components
 */

'use client';

import { useSession as useNextAuthSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

export function useSession() {
    const { data: session, status, update } = useNextAuthSession();
    const router = useRouter();

    const isLoading = status === 'loading';
    const isAuthenticated = status === 'authenticated';
    const user = session?.user;
    const accessToken = session?.accessToken;

    // Check if user is admin
    const isAdmin = user?.isAdmin || user?.role === 'admin';

    // Check if user has specific role (admin or user)
    const hasRole = useCallback(
        (role: 'user' | 'admin') => {
            if (!user) return false;
            return user.role === role;
        },
        [user]
    );

    // Check if user has specific plan
    const hasPlan = useCallback(
        (plan: 'free' | 'basic' | 'pro' | 'premium' | 'enterprise') => {
            if (!user) return false;
            return user.plan === plan;
        },
        [user]
    );

    // Check if user has at least a specific plan level
    const hasPlanLevel = useCallback(
        (minPlan: 'free' | 'basic' | 'pro' | 'premium' | 'enterprise') => {
            if (!user) return false;
            const planLevels: Record<string, number> = { free: 0, basic: 1, pro: 2, premium: 3, enterprise: 4 };
            return (planLevels[user.plan] || 0) >= (planLevels[minPlan] || 0);
        },
        [user]
    );

    // Refresh user data from backend
    const refreshUser = useCallback(async () => {
        if (!accessToken) return;

        try {
            const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
            const response = await fetch(`${API_URL}/api/user/me`, {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const userData = data.data;

                // Update session with new user data
                await update({
                    user: {
                        ...user,
                        role: userData.role,
                        plan: userData.plan,
                        isAdmin: userData.isAdmin,
                    },
                });
            }
        } catch (error) {
            console.error('Failed to refresh user:', error);
        }
    }, [accessToken, user, update]);

    return {
        session,
        user,
        accessToken,
        status,
        isLoading,
        isAuthenticated,
        isAdmin,
        hasRole,
        hasPlan,
        hasPlanLevel,
        refreshUser,
        update,
    };
}

export default useSession;
