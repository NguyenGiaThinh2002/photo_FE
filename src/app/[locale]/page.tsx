/**
 * Landing Page
 * Trang chủ giới thiệu sản phẩm
 */

'use client';

import {
    MessageSquare,
    Image as ImageIcon,
    Wand2,
    Zap,
    Phone,
    Mail,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { LandingNavbar, HeroButtons, PricingSection, Logo } from '@/components';
import FloatingContact from '@/components/FloatingContact';

export default function HomePage() {
    const locale = useLocale();

    const features = [
        {
            icon: MessageSquare,
            titleVi: 'Chat AI',
            titleEn: 'AI Chat',
            descriptionVi: 'Trò chuyện với AI thông minh, hỗ trợ nhiều ngôn ngữ và context dài.',
            descriptionEn: 'Chat with intelligent AI, supporting multiple languages and long context.',
            href: '/dashboard/ai/chat',
        },
        {
            icon: ImageIcon,
            titleVi: 'Tạo Hình Ảnh',
            titleEn: 'Image Generation',
            descriptionVi: 'Tạo hình ảnh chất lượng cao từ mô tả văn bản với nhiều style khác nhau.',
            descriptionEn: 'Create high-quality images from text descriptions with various styles.',
            href: '/dashboard/ai/image',
        },
        {
            icon: Wand2,
            titleVi: 'Chỉnh Sửa Ảnh AI',
            titleEn: 'AI Photo Editing',
            descriptionVi: 'Chỉnh sửa ảnh thông minh với AI: xóa nền, thay đổi phông nền, và nhiều hơn nữa.',
            descriptionEn: 'Smart photo editing with AI: remove background, change scenery, and more.',
            href: '/dashboard/ai/generative-fill',
        },
    ];

    const isVi = locale === 'vi';

    return (
        <div className="min-h-screen bg-white">
            {/* Navbar */}
            <LandingNavbar />

            {/* Spacer for fixed navbar */}
            <div className="h-16" />

            {/* Hero */}
            <section className="relative overflow-hidden py-12 sm:py-20 lg:py-32">
                <div className="absolute inset-0 bg-gradient-to-br from-brand-50 via-white to-orange-50" />
                <div className="relative mx-auto max-w-7xl 2xl:max-w-[1400px] px-4 sm:px-6 lg:px-8 text-center">
                    <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-sm text-brand-600">
                        <Zap className="h-4 w-4" />
                        Powered by Google Gemini
                    </div>

                    <h1 className="mt-6 text-4xl font-bold tracking-tight text-dark-900 sm:text-6xl">
                        {isVi ? 'Nền tảng AI' : 'AI Platform'}
                        <br />
                        <span className="bg-gradient-to-r from-brand-500 to-orange-500 bg-clip-text text-transparent">
                            {isVi ? 'cho mọi nhu cầu' : 'for all your needs'}
                        </span>
                    </h1>

                    <p className="mx-auto mt-6 max-w-2xl text-lg text-dark-600">
                        {isVi
                            ? 'Trải nghiệm sức mạnh của AI với Chat, Tạo ảnh và Chỉnh sửa ảnh AI. Tích hợp dễ dàng, thanh toán linh hoạt.'
                            : 'Experience the power of AI with Chat, Image Generation and AI Photo Editing. Easy integration, flexible payment.'}
                    </p>

                    <HeroButtons />
                </div>
            </section>

            {/* Features */}
            <section className="py-12 sm:py-20 bg-gray-50">
                <div className="mx-auto max-w-7xl 2xl:max-w-[1400px] px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <h2 className="text-3xl font-bold text-dark-900">
                            {isVi ? 'Tính năng nổi bật' : 'Key Features'}
                        </h2>
                        <p className="mt-4 text-dark-600">
                            {isVi
                                ? 'Khám phá những gì bạn có thể làm với Appvip'
                                : 'Discover what you can do with Appvip'}
                        </p>
                    </div>

                    <div className="mt-8 sm:mt-12 grid gap-6 sm:gap-8 sm:grid-cols-2 lg:grid-cols-3">
                        {features.map((feature, idx) => (
                            <Link
                                key={idx}
                                href={`/${locale}${feature.href}`}
                                className="rounded-2xl border border-dark-200 bg-white p-8 shadow-sm transition-all hover:shadow-md hover:border-brand-300 cursor-pointer group"
                            >
                                <div className="inline-flex rounded-xl bg-brand-100 p-3 group-hover:bg-brand-200 transition-colors">
                                    <feature.icon className="h-6 w-6 text-brand-500" />
                                </div>
                                <h3 className="mt-4 text-xl font-semibold text-dark-900 group-hover:text-brand-600 transition-colors">
                                    {isVi ? feature.titleVi : feature.titleEn}
                                </h3>
                                <p className="mt-2 text-dark-600">
                                    {isVi ? feature.descriptionVi : feature.descriptionEn}
                                </p>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Pricing Section */}
            <PricingSection
                showTitle={true}
                variant="landing"
                className="bg-gradient-to-br from-slate-50 via-white to-slate-50"
            />

            {/* Footer */}
            <footer className="border-t border-dark-200 bg-white py-8 sm:py-12">
                <div className="mx-auto max-w-7xl 2xl:max-w-[1400px] px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
                        <div className="flex items-center">
                            <Logo
                                height={28}
                            />
                        </div>
                        <p className="text-sm text-dark-500">
                            © 2026 Appvip. All rights reserved.
                        </p>
                    </div>
                </div>
            </footer>

            {/* Floating Contact Widget */}
            <FloatingContact />
        </div>
    );
}
