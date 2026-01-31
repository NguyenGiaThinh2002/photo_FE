/**
 * Hero Buttons Component
 * Nút CTA trong hero section - hiển thị khác nhau dựa trên trạng thái đăng nhập
 */

'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useAuth } from '@/hooks/useAuth';
import { ArrowRight, LayoutDashboard } from 'lucide-react';

export default function HeroButtons() {
    const locale = useLocale();
    const { user, isAuthenticated } = useAuth();

    const isVi = locale === 'vi';

    if (isAuthenticated && user) {
        // User đã đăng nhập - hiển thị nút đến Dashboard
        return (
            <div className="mt-10 flex items-center justify-center gap-4">
                <Link
                    href={`/${locale}/dashboard`}
                    className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-6 py-3 text-sm font-medium text-white hover:bg-brand-600"
                >
                    <LayoutDashboard className="h-4 w-4" />
                    {isVi ? 'Đi đến Dashboard' : 'Go to Dashboard'}
                </Link>
                <Link
                    href={`/${locale}/dashboard/ai/chat`}
                    className="rounded-lg border border-dark-300 px-6 py-3 text-sm font-medium text-dark-700 hover:bg-dark-50"
                >
                    {isVi ? 'Bắt đầu Chat AI' : 'Start AI Chat'}
                </Link>
            </div>
        );
    }

    // User chưa đăng nhập - hiển thị nút đăng ký/đăng nhập
    return (
        <div className="mt-10 flex items-center justify-center gap-4">
            <Link
                href={`/${locale}/register`}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-6 py-3 text-sm font-medium text-white hover:bg-brand-600"
            >
                {isVi ? 'Bắt đầu miễn phí' : 'Start for free'}
                <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
                href={`/${locale}/login`}
                className="rounded-lg border border-dark-300 px-6 py-3 text-sm font-medium text-dark-700 hover:bg-dark-50"
            >
                {isVi ? 'Đăng nhập' : 'Login'}
            </Link>
        </div>
    );
}
