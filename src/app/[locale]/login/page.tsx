/**
 * Login Page - Modern Design
 */

'use client';

import { useState, useTransition, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { signIn, signOut } from 'next-auth/react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Sparkles, Zap, Shield } from 'lucide-react';

import { LanguageSwitcher, Link, Logo } from '@/components';
import { clearAllCookies } from '@/utils/cookies';
import { clearTokenCache } from '@/services/apiClient';

type LoginForm = {
    email: string;
    password: string;
};

export default function LoginPage() {
    const t = useTranslations();
    const locale = useLocale();
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl') || `/${locale}`;
    const error = searchParams.get('error');

    const [showPassword, setShowPassword] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    const loginSchema = z.object({
        email: z.string().email(t('auth.validation.emailInvalid')),
        password: z.string().min(1, t('auth.validation.passwordMin')),
    });

    // Track if session cleanup has been done
    const sessionCleanedRef = useRef(false);
    // Track if error toast has been shown
    const errorShownRef = useRef(false);

    // Clear session when arriving with SessionExpired error - runs only ONCE
    // Note: Cookies are now cleared in middleware, but we still need to clear client-side cache
    useEffect(() => {
        if (error === 'SessionExpired' && !sessionCleanedRef.current) {
            sessionCleanedRef.current = true;

            // Clear client-side caches (cookies should already be cleared by middleware)
            clearAllCookies();
            clearTokenCache();

            // Sign out from NextAuth to clear any remaining session state
            // Use redirect: false to prevent any redirect loop
            signOut({ redirect: false }).catch(() => { });

            // Clean up URL params after a short delay to ensure page has loaded
            setTimeout(() => {
                const newUrl = new URL(window.location.href);
                newUrl.searchParams.delete('error');
                // Keep callbackUrl for after login
                window.history.replaceState({}, '', newUrl.pathname + newUrl.search);
            }, 100);
        }
    }, [error]);

    // Handle error messages from URL params - only show once
    useEffect(() => {
        if (!error || errorShownRef.current) return;

        errorShownRef.current = true;

        const errorMessages: Record<string, string> = {
            PKCEError: t('errors.general'),
            SessionExpired: t('errors.unauthorized'),
            CredentialsSignin: t('auth.validation.emailInvalid'),
            OAuthAccountNotLinked: t('errors.general'),
            default: t('errors.general'),
        };

        toast.error(errorMessages[error] || errorMessages.default);
    }, [error, t]);

    // Check if already logged in and redirect (skip if session expired)
    useEffect(() => {
        // Skip session check if we just cleared session due to expiry
        if (error === 'SessionExpired' || error === 'PKCEError') {
            return;
        }

        const checkSession = async () => {
            const { getSession } = await import('next-auth/react');
            const session = await getSession();

            if (session?.user) {
                if (session.user.isAdmin || session.user.role === 'admin') {
                    router.push(`/${locale}/admin`);
                } else {
                    router.push(`/${locale}/dashboard`);
                }
            }
        };

        checkSession();
    }, [router, error, locale]);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginForm>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginForm) => {
        startTransition(async () => {
            try {
                // Always clear old session data before login to prevent conflicts
                clearAllCookies();
                clearTokenCache();

                // Sign out from NextAuth first to ensure clean state
                await signOut({ redirect: false }).catch(() => { });

                // Small delay to ensure cleanup is complete
                await new Promise(resolve => setTimeout(resolve, 100));

                const result = await signIn('credentials', {
                    email: data.email,
                    password: data.password,
                    redirect: false,
                });

                if (result?.error) {
                    toast.error(t('auth.validation.emailInvalid'));
                    return;
                }

                if (!result?.ok) {
                    toast.error(t('errors.general'));
                    return;
                }

                toast.success(t('auth.loginSuccess'));
                await new Promise(resolve => setTimeout(resolve, 300));

                const { getSession } = await import('next-auth/react');
                const session = await getSession();

                if (session?.user?.isAdmin || session?.user?.role === 'admin') {
                    // Preserve locale when redirecting to admin
                    router.push(`/${locale}/admin`);
                } else {
                    // callbackUrl should already include locale from middleware
                    // But ensure it has locale prefix if it doesn't
                    let finalCallbackUrl = callbackUrl;
                    if (!callbackUrl.startsWith(`/${locale}/`) && callbackUrl.startsWith('/')) {
                        // Check if callbackUrl already has a locale (e.g., /vi, /en, /vi/..., /en/...)
                        // Match both /vi and /vi/ patterns
                        const hasLocale = /^\/(vi|en)(\/|$)/.test(callbackUrl);
                        if (!hasLocale) {
                            finalCallbackUrl = `/${locale}${callbackUrl}`;
                        }
                    }
                    router.push(finalCallbackUrl);
                }
                router.refresh();
            } catch (error) {
                toast.error(t('errors.general'));
            }
        });
    };

    const handleGoogleLogin = async () => {
        setIsGoogleLoading(true);
        try {
            await signIn('google', { redirect: true });
        } catch (error) {
            toast.error(t('errors.general'));
            setIsGoogleLoading(false);
        }
    };

    const features = [
        { icon: Sparkles, text: t('auth.unlimitedChat') },
        { icon: Zap, text: t('auth.freeImages') },
        { icon: Shield, text: t('auth.multiLanguage') },
    ];

    return (
        <div className="min-h-screen flex">
            {/* Left Panel - Branding */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-30">
                    <div className="absolute top-0 left-0 w-96 h-96 bg-brand-500/30 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
                    <div className="absolute bottom-0 right-0 w-96 h-96 bg-orange-500/20 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
                </div>

                <div className="relative z-10 flex flex-col justify-between w-full p-12">
                    {/* Logo */}
                    <Link href="/" className="flex items-center">
                        <Logo
                            height={56}
                        />
                    </Link>

                    {/* Main Content */}
                    <div className="max-w-md">
                        <h1 className="text-4xl font-bold text-white leading-tight">
                            {locale === 'vi' ? 'Nền tảng AI' : 'AI Platform'}
                            <span className="block text-brand-400">{locale === 'vi' ? 'cho mọi nhu cầu' : 'for all needs'}</span>
                        </h1>
                        <p className="mt-6 text-lg text-slate-400 leading-relaxed">
                            {locale === 'vi'
                                ? 'Trải nghiệm sức mạnh của trí tuệ nhân tạo với các công cụ tạo nội dung, hình ảnh và hỗ trợ công việc hiệu quả.'
                                : 'Experience the power of artificial intelligence with content creation tools, images, and effective work support.'
                            }
                        </p>

                        {/* Features */}
                        <div className="mt-10 space-y-4">
                            {features.map((feature, index) => (
                                <div key={index} className="flex items-center gap-4">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10">
                                        <feature.icon className="h-5 w-5 text-brand-400" />
                                    </div>
                                    <span className="text-slate-300">{feature.text}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer */}
                    <p className="text-sm text-slate-500">
                        © {new Date().getFullYear()} Appvip. All rights reserved.
                    </p>
                </div>
            </div>

            {/* Right Panel - Form */}
            <div className="flex-1 flex flex-col bg-white">
                {/* Top Bar */}
                <div className="flex items-center justify-between p-6">
                    {/* Mobile Logo */}
                    <Link href="/" className="lg:hidden flex items-center">
                        <Logo
                            height={40}
                        />
                    </Link>
                    <div className="lg:ml-auto">
                        <LanguageSwitcher />
                    </div>
                </div>

                {/* Form Container */}
                <div className="flex-1 flex items-center justify-center px-6 pb-12">
                    <div className="w-full max-w-[400px]">
                        {/* Header */}
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-bold text-slate-900">
                                {t('auth.welcomeBack')}
                            </h2>
                            <p className="mt-2 text-slate-600">
                                {t('auth.loginDescription')}
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Email
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                    <input
                                        type="email"
                                        placeholder="name@company.com"
                                        className="w-full h-12 pl-12 pr-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent focus:bg-white transition-all"
                                        {...register('email')}
                                    />
                                </div>
                                {errors.email && (
                                    <p className="mt-2 text-sm text-red-500">{errors.email.message}</p>
                                )}
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-sm font-medium text-slate-700">
                                        {t('auth.password')}
                                    </label>
                                    <Link
                                        href="/forgot-password"
                                        className="text-sm text-brand-600 hover:text-brand-700 font-medium"
                                    >
                                        {t('auth.forgotPassword')}
                                    </Link>
                                </div>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        className="w-full h-12 pl-12 pr-12 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent focus:bg-white transition-all"
                                        {...register('password')}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="mt-2 text-sm text-red-500">{errors.password.message}</p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={isPending}
                                className="w-full h-12 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 group"
                            >
                                {isPending ? (
                                    <>
                                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                        <span>{t('common.loading')}</span>
                                    </>
                                ) : (
                                    <>
                                        <span>{t('auth.login')}</span>
                                        <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                    </>
                                )}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="relative my-8">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200" />
                            </div>
                            <div className="relative flex justify-center">
                                <span className="bg-white px-4 text-sm text-slate-500">{t('auth.orContinueWith')}</span>
                            </div>
                        </div>

                        {/* Google Button */}
                        <button
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={isGoogleLoading || isPending}
                            className="w-full flex items-center justify-center gap-3 h-12 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {isGoogleLoading ? (
                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
                            ) : (
                                <svg className="h-5 w-5" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                </svg>
                            )}
                            <span>{t('auth.loginWithGoogle')}</span>
                        </button>

                        {/* Register Link */}
                        <p className="mt-8 text-center text-slate-600">
                            {t('auth.dontHaveAccount')}{' '}
                            <Link href="/register" className="text-brand-600 hover:text-brand-700 font-semibold">
                                {t('auth.createAccount')}
                            </Link>
                        </p>

                        {/* Terms */}
                        <p className="mt-6 text-center text-xs text-slate-500">
                            {t('auth.byRegistering')}{' '}
                            <Link href="/terms" className="text-slate-700 hover:underline">
                                {t('auth.termsOfService')}
                            </Link>
                            {' '}{t('auth.and')}{' '}
                            <Link href="/privacy" className="text-slate-700 hover:underline">
                                {t('auth.privacyPolicy')}
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
