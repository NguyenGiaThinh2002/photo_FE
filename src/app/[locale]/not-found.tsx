/**
 * 404 Not Found Page
 * Trang hiển thị khi không tìm thấy trang yêu cầu
 */

'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Home, ArrowLeft, Search, Sparkles } from 'lucide-react';
import { Button, LanguageSwitcher } from '@/components';

export default function NotFoundPage() {
    const t = useTranslations('notFound');

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 flex flex-col">
            {/* Language Switcher */}
            <div className="fixed top-4 right-4 z-50">
                <LanguageSwitcher />
            </div>

            {/* Main Content */}
            <div className="flex-1 flex items-center justify-center px-4 py-16">
                <div className="max-w-2xl mx-auto text-center">
                    {/* Animated 404 */}
                    <div className="relative mb-8">
                        {/* Background decoration */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-64 h-64 bg-gradient-to-r from-brand-200 to-orange-200 rounded-full opacity-30 blur-3xl animate-pulse" />
                        </div>

                        {/* 404 Text */}
                        <h1 className="relative text-[150px] sm:text-[200px] font-black text-transparent bg-clip-text bg-gradient-to-r from-brand-500 via-orange-500 to-red-500 leading-none select-none">
                            404
                        </h1>

                        {/* Floating elements */}
                        <div className="absolute top-1/2 left-1/4 transform -translate-y-1/2 animate-bounce">
                            <div className="w-4 h-4 bg-brand-400 rounded-full opacity-60" />
                        </div>
                        <div className="absolute top-1/3 right-1/4 transform -translate-y-1/2 animate-bounce delay-100">
                            <div className="w-3 h-3 bg-purple-400 rounded-full opacity-60" />
                        </div>
                        <div className="absolute bottom-1/4 right-1/3 transform animate-bounce delay-200">
                            <div className="w-2 h-2 bg-pink-400 rounded-full opacity-60" />
                        </div>
                    </div>

                    {/* Robot/Astronaut illustration */}
                    <div className="mb-8 flex justify-center">
                        <div className="relative">
                            <div className="w-32 h-32 bg-gradient-to-br from-brand-100 to-orange-100 rounded-full flex items-center justify-center shadow-lg">
                                <svg
                                    className="w-20 h-20 text-brand-500"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    {/* Astronaut helmet */}
                                    <circle cx="12" cy="10" r="7" />
                                    <circle cx="12" cy="10" r="5" className="fill-white" />
                                    {/* Visor reflection */}
                                    <path d="M9 8 Q12 6 15 8" className="stroke-brand-300" />
                                    {/* Body */}
                                    <path d="M8 17 L8 20 M16 17 L16 20" />
                                    <rect
                                        x="7"
                                        y="16"
                                        width="10"
                                        height="5"
                                        rx="2"
                                        className="fill-brand-100"
                                    />
                                    {/* Antenna */}
                                    <path d="M12 3 L12 1" />
                                    <circle cx="12" cy="1" r="0.5" className="fill-brand-500" />
                                </svg>
                            </div>
                            {/* Stars around */}
                            <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-yellow-400 animate-pulse" />
                            <Sparkles className="absolute -bottom-1 -left-3 w-5 h-5 text-yellow-300 animate-pulse delay-150" />
                        </div>
                    </div>

                    {/* Title */}
                    <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                        {t('title')}
                    </h2>

                    {/* Description */}
                    <p className="text-lg text-gray-600 mb-8 max-w-md mx-auto">
                        {t('description')}
                    </p>

                    {/* Error details card */}
                    <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 mb-8 shadow-lg border border-gray-100 max-w-md mx-auto">
                        <div className="flex items-center gap-3 text-left">
                            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <Search className="w-5 h-5 text-red-500" />
                            </div>
                            <div>
                                <p className="font-semibold text-gray-900">{t('errorCode')}</p>
                                <p className="text-sm text-gray-500">{t('errorMessage')}</p>
                            </div>
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/">
                            <Button size="lg" className="gap-2 px-8">
                                <Home className="w-5 h-5" />
                                {t('goHome')}
                            </Button>
                        </Link>
                        <button
                            onClick={() => window.history.back()}
                            className="flex items-center gap-2 px-6 py-3 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                        >
                            <ArrowLeft className="w-5 h-5" />
                            {t('goBack')}
                        </button>
                    </div>

                    {/* Helpful links */}
                    <div className="mt-12 pt-8 border-t border-gray-200">
                        <p className="text-sm text-gray-500 mb-4">{t('helpfulLinks')}</p>
                        <div className="flex flex-wrap items-center justify-center gap-4">
                            <Link
                                href="/dashboard"
                                className="text-brand-500 hover:text-brand-600 font-medium text-sm hover:underline"
                            >
                                {t('dashboard')}
                            </Link>
                            <span className="text-gray-300">•</span>
                            <Link
                                href="/dashboard/ai/generative-fill"
                                className="text-brand-500 hover:text-brand-600 font-medium text-sm hover:underline"
                            >
                                {t('createImage')}
                            </Link>
                            <span className="text-gray-300">•</span>
                            <Link
                                href="/dashboard/billing"
                                className="text-brand-500 hover:text-brand-600 font-medium text-sm hover:underline"
                            >
                                {t('billing')}
                            </Link>
                            <span className="text-gray-300">•</span>
                            <Link
                                href="/login"
                                className="text-brand-500 hover:text-brand-600 font-medium text-sm hover:underline"
                            >
                                {t('login')}
                            </Link>
                        </div>
                        <p className="mt-2">© 2026 All rights reserved.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
