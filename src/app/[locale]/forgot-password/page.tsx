/**
 * Forgot Password Page
 */

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, KeyRound } from 'lucide-react';

import { Button, Input, Logo } from '@/components';
import { authService } from '@/services/auth.service';

type ForgotPasswordForm = {
    email: string;
};

type VerifyCodeForm = {
    code: string;
};

const forgotPasswordSchema = z.object({
    email: z.string().email('Email không hợp lệ'),
});

const verifyCodeSchema = z.object({
    code: z.string().length(6, 'Mã xác thực phải có 6 chữ số').regex(/^\d{6}$/, 'Mã xác thực chỉ chứa số'),
});

export default function ForgotPasswordPage() {
    const t = useTranslations();
    const router = useRouter();
    const [step, setStep] = useState<'email' | 'code' | 'success'>('email');
    const [email, setEmail] = useState('');

    const {
        register: registerEmail,
        handleSubmit: handleSubmitEmail,
        formState: { errors: emailErrors, isSubmitting: isSubmittingEmail },
    } = useForm<ForgotPasswordForm>({
        resolver: zodResolver(forgotPasswordSchema),
    });

    const {
        register: registerCode,
        handleSubmit: handleSubmitCode,
        formState: { errors: codeErrors, isSubmitting: isSubmittingCode },
        setError,
    } = useForm<VerifyCodeForm>({
        resolver: zodResolver(verifyCodeSchema),
    });

    const onSubmitEmail = async (data: ForgotPasswordForm) => {
        try {
            await authService.forgotPassword(data.email);
            setEmail(data.email);
            setStep('code');
            toast.success('Đã gửi email khôi phục mật khẩu!');
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || 'Không thể gửi email. Vui lòng thử lại sau.';
            toast.error(errorMessage);
        }
    };

    const onSubmitCode = async (data: VerifyCodeForm) => {
        try {
            const result = await authService.verifyResetCode(email, data.code);
            toast.success('Mã xác thực hợp lệ!');
            // Chuyển sang trang reset password với token
            router.push(`/reset-password?token=${result.token}`);
        } catch (error: any) {
            // Get error message from response
            const errorMessage = error?.response?.data?.error?.message
                || error?.response?.data?.message
                || 'Mã xác thực không hợp lệ. Vui lòng thử lại.';

            // Set error in form field
            setError('code', {
                type: 'manual',
                message: errorMessage,
            });

            // Also show toast for user feedback
            toast.error(errorMessage);
        }
    };

    return (
        <div className="flex min-h-screen">
            {/* Left side - Form */}
            <div className="flex flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:flex-none lg:px-20 xl:px-24">
                <div className="mx-auto w-full max-w-sm lg:w-96">
                    {/* Logo */}
                    <div className="flex items-center">
                        <Logo
                            height={48}
                        />
                    </div>

                    {step === 'email' && (
                        <>
                            <h2 className="mt-8 text-2xl font-bold text-dark-900">
                                {t('auth.forgotPasswordTitle')}
                            </h2>
                            <p className="mt-2 text-sm text-dark-600">
                                {t('auth.forgotPasswordDescription')}
                            </p>

                            {/* Form */}
                            <form onSubmit={handleSubmitEmail(onSubmitEmail)} className="mt-8 space-y-6">
                                <Input
                                    label={t('auth.email')}
                                    type="email"
                                    placeholder="you@example.com"
                                    leftIcon={<Mail className="h-5 w-5" />}
                                    error={emailErrors.email?.message}
                                    {...registerEmail('email')}
                                />

                                <Button
                                    type="submit"
                                    className="w-full"
                                    size="lg"
                                    isLoading={isSubmittingEmail}
                                >
                                    {t('auth.sendResetLink')}
                                </Button>
                            </form>

                            {/* Back to login */}
                            <div className="mt-6">
                                <Link
                                    href="/login"
                                    className="inline-flex items-center gap-2 text-sm text-brand-500 hover:text-brand-600"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    {t('auth.backToLogin')}
                                </Link>
                            </div>
                        </>
                    )}

                    {step === 'code' && (
                        <>
                            <h2 className="mt-8 text-2xl font-bold text-dark-900">
                                Nhập mã xác thực
                            </h2>
                            <p className="mt-2 text-sm text-dark-600">
                                Chúng tôi đã gửi mã xác thực 6 chữ số đến <strong>{email}</strong>
                            </p>

                            {/* Form */}
                            <form onSubmit={handleSubmitCode(onSubmitCode)} className="mt-8 space-y-6">
                                <Input
                                    label="Mã xác thực"
                                    type="text"
                                    placeholder="000000"
                                    maxLength={6}
                                    leftIcon={<KeyRound className="h-5 w-5" />}
                                    error={codeErrors.code?.message}
                                    {...registerCode('code', {
                                        onChange: (e) => {
                                            // Chỉ cho phép nhập số
                                            e.target.value = e.target.value.replace(/\D/g, '');
                                        },
                                    })}
                                />

                                <Button
                                    type="submit"
                                    className="w-full"
                                    size="lg"
                                    isLoading={isSubmittingCode}
                                >
                                    Xác thực
                                </Button>
                            </form>

                            <p className="mt-4 text-center text-xs text-dark-500">
                                Không nhận được mã?{' '}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStep('email');
                                        setEmail('');
                                    }}
                                    className="font-medium text-brand-500 hover:text-brand-600"
                                >
                                    Gửi lại
                                </button>
                            </p>

                            {/* Back to login */}
                            <div className="mt-6">
                                <Link
                                    href="/login"
                                    className="inline-flex items-center gap-2 text-sm text-brand-500 hover:text-brand-600"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    {t('auth.backToLogin')}
                                </Link>
                            </div>
                        </>
                    )}

                    {step === 'success' && (
                        <>
                            <div className="mt-8">
                                {/* Success icon */}
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                                    <svg
                                        className="h-8 w-8 text-green-600"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M5 13l4 4L19 7"
                                        />
                                    </svg>
                                </div>

                                <h2 className="mt-6 text-center text-2xl font-bold text-dark-900">
                                    {t('auth.checkYourEmail')}
                                </h2>
                                <p className="mt-2 text-center text-sm text-dark-600">
                                    {t('auth.resetLinkSent')} <strong>{email}</strong>
                                </p>

                                {/* Back to login */}
                                <div className="mt-8 text-center">
                                    <Link
                                        href="/login"
                                        className="inline-flex items-center gap-2 text-sm text-brand-500 hover:text-brand-600"
                                    >
                                        <ArrowLeft className="h-4 w-4" />
                                        {t('auth.backToLogin')}
                                    </Link>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Right side - Image */}
            <div className="relative hidden flex-1 lg:block">
                <div className="absolute inset-0 bg-gradient-to-br from-brand-500 to-orange-600">
                    <div className="flex h-full items-center justify-center p-12">
                        <div className="max-w-md text-center text-white">
                            <h2 className="text-3xl font-bold">
                                Đừng lo lắng!
                            </h2>
                            <p className="mt-4 text-lg text-brand-100">
                                Chúng tôi sẽ giúp bạn khôi phục mật khẩu và quay lại sử dụng dịch vụ Appvip ngay lập tức.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
