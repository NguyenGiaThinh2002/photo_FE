/**
 * Auth Guard Component
 * Component để yêu cầu đăng nhập
 */

'use client';

import { ReactNode } from 'react';
import { useSession } from '@/hooks/useSession';
import { redirect } from 'next/navigation';
import Link from 'next/link';

interface AuthGuardProps {
    children: ReactNode;
    fallback?: ReactNode;
    redirectTo?: string;
}

/**
 * Component bảo vệ nội dung yêu cầu đăng nhập
 * 
 * @example
 * <AuthGuard>
 *   <ProtectedContent />
 * </AuthGuard>
 */
export function AuthGuard({
    children,
    fallback,
    redirectTo = '/login',
}: AuthGuardProps) {
    const { isLoading, isAuthenticated } = useSession();

    // Loading state
    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="h-12 w-12 mx-auto animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
                    <p className="mt-4 text-dark-600">Đang tải...</p>
                </div>
            </div>
        );
    }

    // Not authenticated
    if (!isAuthenticated) {
        if (redirectTo) {
            redirect(redirectTo);
        }
        return fallback || (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-dark-900">Vui lòng đăng nhập</h2>
                    <p className="text-dark-600 mt-2 mb-6">
                        Bạn cần đăng nhập để truy cập nội dung này.
                    </p>
                    <Link
                        href="/login"
                        className="inline-flex items-center px-6 py-3 rounded-lg bg-brand-500 text-white hover:bg-brand-600 transition-colors"
                    >
                        Đăng nhập
                    </Link>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}

export default AuthGuard;
