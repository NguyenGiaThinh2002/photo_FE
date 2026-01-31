/**
 * Landing Navbar Component
 * Navbar cho trang landing với hỗ trợ user đã đăng nhập
 */

'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from 'next-auth/react';
import { useState, useRef, useEffect } from 'react';
import { LogOut, User, Settings, LayoutDashboard, Shield } from 'lucide-react';
import { LanguageSwitcher, Logo } from '@/components';
import { clearAllCookies } from '@/utils/cookies';

export default function LandingNavbar() {
    const locale = useLocale();
    const { user, isAuthenticated } = useAuth();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const isVi = locale === 'vi';

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = async () => {
        setIsDropdownOpen(false);
        // Xóa toàn bộ cookies khi đăng xuất
        clearAllCookies();
        await signOut({ callbackUrl: `/${locale}/login` });
    };

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 border-b border-dark-100 bg-white/95 backdrop-blur-sm">
            <div className="flex h-16 items-center justify-between" style={{ paddingLeft: '15px', paddingRight: '15px' }}>
                {/* Left side: Logo + Navigation Links */}
                <div className="flex items-center gap-8">
                    <Link href={`/${locale}`} className="flex items-center">
                        <Logo
                            height={40}
                        />
                    </Link>

                    {/* Navigation Links */}
                    <div className="hidden items-center gap-6 md:flex">
                        <Link
                            href={`/${locale}/dashboard/ai/generative-fill`}
                            className="text-sm font-medium text-dark-600 hover:text-dark-900"
                        >
                            {isVi ? 'Chỉnh sửa ảnh AI' : 'AI Photo Edit'}
                        </Link>
                        <Link
                            href={`/${locale}/dashboard/ai/image`}
                            className="text-sm font-medium text-dark-600 hover:text-dark-900"
                        >
                            {isVi ? 'Tạo hình ảnh AI' : 'AI Image Generation'}
                        </Link>
                        <Link
                            href={`/${locale}/dashboard/ai/chat`}
                            className="text-sm font-medium text-dark-600 hover:text-dark-900"
                        >
                            {isVi ? 'Trò chuyện AI' : 'AI Chat'}
                        </Link>
                        <a
                            href="#pricing"
                            className="text-sm font-medium text-dark-600 hover:text-dark-900"
                        >
                            {isVi ? 'Bảng giá' : 'Pricing'}
                        </a>
                    </div>
                </div>

                {/* Right side: Language + User */}
                <div className="flex items-center gap-4">
                    <LanguageSwitcher />

                    {isAuthenticated && user ? (
                        /* User is logged in - show user menu */
                        <div className="relative" ref={dropdownRef}>
                            <button
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                className="flex items-center gap-2 rounded-lg border border-dark-200 px-3 py-1.5 transition-colors hover:bg-dark-50"
                            >
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-medium text-white">
                                    {user.email?.charAt(0).toUpperCase() || 'U'}
                                </div>
                                <span className="hidden text-sm font-medium text-dark-700 sm:block">
                                    {user.email?.split('@')[0]}
                                </span>
                            </button>

                            {/* Dropdown Menu */}
                            {isDropdownOpen && (
                                <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border border-dark-200 bg-white py-2 shadow-lg">
                                    {/* User Info */}
                                    <div className="border-b border-dark-100 px-4 pb-2">
                                        <p className="text-sm font-medium text-dark-900">{user.email?.split('@')[0] || 'User'}</p>
                                        <p className="text-xs text-dark-500">{user.email}</p>
                                        {user.plan && (
                                            <span className="mt-1 inline-block rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700 capitalize">
                                                {user.plan}
                                            </span>
                                        )}
                                    </div>

                                    {/* Menu Items */}
                                    <div className="py-1">
                                        <Link
                                            href={`/${locale}/dashboard`}
                                            className="flex items-center gap-2 px-4 py-2 text-sm text-dark-700 hover:bg-dark-50"
                                            onClick={() => setIsDropdownOpen(false)}
                                        >
                                            <LayoutDashboard className="h-4 w-4" />
                                            {isVi ? 'Bảng điều khiển' : 'Dashboard'}
                                        </Link>

                                        <Link
                                            href={`/${locale}/dashboard/settings`}
                                            className="flex items-center gap-2 px-4 py-2 text-sm text-dark-700 hover:bg-dark-50"
                                            onClick={() => setIsDropdownOpen(false)}
                                        >
                                            <Settings className="h-4 w-4" />
                                            {isVi ? 'Cài đặt' : 'Settings'}
                                        </Link>

                                        {(user.role === 'admin' || user.isAdmin) && (
                                            <Link
                                                href={`/${locale}/admin`}
                                                className="flex items-center gap-2 px-4 py-2 text-sm text-dark-700 hover:bg-dark-50"
                                                onClick={() => setIsDropdownOpen(false)}
                                            >
                                                <Shield className="h-4 w-4" />
                                                {isVi ? 'Quản trị' : 'Admin'}
                                            </Link>
                                        )}
                                    </div>

                                    {/* Logout */}
                                    <div className="border-t border-dark-100 pt-1">
                                        <button
                                            onClick={handleLogout}
                                            className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            {isVi ? 'Đăng xuất' : 'Logout'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        /* User not logged in - show login/register buttons */
                        <Link
                            href={`/${locale}/login`}
                            className="flex items-center gap-2 rounded-lg border border-brand-500 px-3 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50 transition-colors"
                        >
                            <User className="h-4 w-4" />
                            <span>{isVi ? 'Đăng nhập/Đăng ký' : 'Login/Register'}</span>
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
}
