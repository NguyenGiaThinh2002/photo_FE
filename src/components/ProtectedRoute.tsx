/**
 * ProtectedRoute Component
 * Wrapper component để bảo vệ routes cần authentication
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Loading } from './Loading';

interface ProtectedRouteProps {
    children: React.ReactNode;
    requiredPlan?: 'free' | 'pro' | 'enterprise';
    requiredRole?: 'admin' | 'user';
    redirectAdminToAdmin?: boolean;
}

export function ProtectedRoute({
    children,
    requiredPlan,
    requiredRole,
    redirectAdminToAdmin = false,
}: ProtectedRouteProps) {
    const router = useRouter();
    const { user, isLoading, isAuthenticated } = useAuth({ required: true });

    useEffect(() => {
        if (!isLoading && isAuthenticated && user && redirectAdminToAdmin) {
            // Nếu là admin và cần redirect về trang admin
            if (user.role === 'admin' || user.isAdmin) {
                router.push('/admin');
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading, isAuthenticated, user?.role, user?.isAdmin, redirectAdminToAdmin]);

    // Show loading while checking auth
    if (isLoading) {
        return <Loading fullScreen text="Đang kiểm tra đăng nhập..." />;
    }

    // Not authenticated - useAuth will redirect
    if (!isAuthenticated || !user) {
        return null;
    }

    // Check admin role requirement
    if (requiredRole === 'admin') {
        if (user.role !== 'admin' && !user.isAdmin) {
            return (
                <div className="flex h-[50vh] flex-col items-center justify-center">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-red-600">
                            Không có quyền truy cập
                        </h2>
                        <p className="mt-2 text-dark-500">
                            Bạn cần quyền Admin để truy cập trang này.
                        </p>
                        <a
                            href="/dashboard"
                            className="mt-4 inline-block rounded-lg bg-brand-500 px-6 py-2 text-white hover:bg-brand-600"
                        >
                            Về Dashboard
                        </a>
                    </div>
                </div>
            );
        }
    }

    // Check plan requirement
    if (requiredPlan) {
        const planLevels: Record<string, number> = { free: 0, basic: 1, pro: 2, premium: 3, enterprise: 4 };
        const userLevel = planLevels[user.plan] || 0;
        const requiredLevel = planLevels[requiredPlan] || 0;

        if (userLevel < requiredLevel) {
            return (
                <div className="flex h-[50vh] flex-col items-center justify-center">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-dark-900">
                            Nâng cấp tài khoản
                        </h2>
                        <p className="mt-2 text-dark-500">
                            Bạn cần gói {requiredPlan.toUpperCase()} để sử dụng tính năng này.
                        </p>
                        <a
                            href="/billing"
                            className="mt-4 inline-block rounded-lg bg-brand-500 px-6 py-2 text-white hover:bg-brand-600"
                        >
                            Nâng cấp ngay
                        </a>
                    </div>
                </div>
            );
        }
    }

    return <>{children}</>;
}

/**
 * AdminProtectedRoute Component
 * Wrapper component để bảo vệ routes cần quyền admin
 */
export function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
    return (
        <ProtectedRoute requiredRole="admin">
            {children}
        </ProtectedRoute>
    );
}

export default ProtectedRoute;
