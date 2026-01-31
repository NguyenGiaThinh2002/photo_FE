/**
 * Role Guard Component
 * Component để kiểm tra quyền truy cập dựa trên role/plan
 */

'use client';

import { ReactNode } from 'react';
import { useSession } from '@/hooks/useSession';
import { redirect } from 'next/navigation';

interface RoleGuardProps {
    children: ReactNode;
    allowedRoles?: ('user' | 'admin')[];
    requiredPlan?: 'free' | 'basic' | 'pro' | 'premium' | 'enterprise';
    adminOnly?: boolean;
    fallback?: ReactNode;
    redirectTo?: string;
}

/**
 * Component bảo vệ nội dung dựa trên role/plan
 * 
 * @example
 * // Chỉ admin mới xem được
 * <RoleGuard adminOnly>
 *   <AdminContent />
 * </RoleGuard>
 * 
 * @example
 * // Cần plan Pro trở lên
 * <RoleGuard requiredPlan="pro" fallback={<UpgradePrompt />}>
 *   <ProFeature />
 * </RoleGuard>
 */
export function RoleGuard({
    children,
    allowedRoles,
    requiredPlan,
    adminOnly = false,
    fallback,
    redirectTo,
}: RoleGuardProps) {
    const { user, isLoading, isAuthenticated, isAdmin, hasPlanLevel } = useSession();

    // Loading state
    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[200px]">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
            </div>
        );
    }

    // Not authenticated
    if (!isAuthenticated || !user) {
        if (redirectTo) {
            redirect(redirectTo);
        }
        return fallback || null;
    }

    // Check admin only
    if (adminOnly && !isAdmin) {
        if (redirectTo) {
            redirect(redirectTo);
        }
        return fallback || (
            <div className="text-center py-10">
                <h3 className="text-lg font-medium text-dark-900">Không có quyền truy cập</h3>
                <p className="text-dark-600 mt-2">Bạn cần quyền admin để xem nội dung này.</p>
            </div>
        );
    }

    // Check allowed roles
    if (allowedRoles && allowedRoles.length > 0) {
        if (!allowedRoles.includes(user.role)) {
            if (redirectTo) {
                redirect(redirectTo);
            }
            return fallback || (
                <div className="text-center py-10">
                    <h3 className="text-lg font-medium text-dark-900">Không có quyền truy cập</h3>
                    <p className="text-dark-600 mt-2">Role của bạn không được phép xem nội dung này.</p>
                </div>
            );
        }
    }

    // Check required plan
    if (requiredPlan && !hasPlanLevel(requiredPlan)) {
        if (redirectTo) {
            redirect(redirectTo);
        }
        return fallback || (
            <div className="text-center py-10">
                <h3 className="text-lg font-medium text-dark-900">Nâng cấp gói của bạn</h3>
                <p className="text-dark-600 mt-2">
                    Tính năng này yêu cầu gói {requiredPlan.toUpperCase()} trở lên.
                </p>
            </div>
        );
    }

    return <>{children}</>;
}

export default RoleGuard;
