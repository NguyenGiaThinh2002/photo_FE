/**
 * Reset Password Page
 */

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button, Input, Logo } from '@/components';
import { authService } from '@/services/auth.service';

type ResetPasswordForm = {
    password: string;
    confirmPassword: string;
};

export default function ResetPasswordPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get('token');
    const t = useTranslations('auth');

    const resetPasswordSchema = z
        .object({
            password: z
                .string()
                .min(8, t('validation.passwordMin'))
                .regex(
                    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                    t('validation.passwordRequirements')
                ),
            confirmPassword: z.string(),
        })
        .refine((data) => data.password === data.confirmPassword, {
            message: t('validation.passwordMismatch'),
            path: ['confirmPassword'],
        });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<ResetPasswordForm>({
        resolver: zodResolver(resetPasswordSchema),
    });

    const password = watch('password', '');

    // Password strength indicators
    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    useEffect(() => {
        if (!token) {
            toast.error(t('invalidToken'));
            router.push('/forgot-password');
        }
    }, [token, router, t]);

    const onSubmit = async (data: ResetPasswordForm) => {
        if (!token) {
            toast.error(t('invalidToken'));
            return;
        }

        setIsSubmitting(true);
        try {
            await authService.resetPassword(token, data.password);
            toast.success(t('resetPasswordSuccess'));
            setTimeout(() => {
                router.push('/login');
            }, 2000);
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || t('resetPasswordError');
            toast.error(errorMessage);

            // Nếu token hết hạn hoặc không hợp lệ, redirect về forgot password
            if (error?.response?.status === 401 || error?.response?.status === 400) {
                setTimeout(() => {
                    router.push('/forgot-password');
                }, 2000);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!token) {
        return null;
    }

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

                    <h2 className="mt-8 text-2xl font-bold text-dark-900">
                        {t('resetPasswordTitle')}
                    </h2>
                    <p className="mt-2 text-sm text-dark-600">
                        {t('resetPasswordDescription')}
                    </p>

                    {/* Form */}
                    <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
                        <Input
                            label={t('newPassword')}
                            type={showPassword ? 'text' : 'password'}
                            placeholder={t('enterNewPassword')}
                            leftIcon={<Lock className="h-5 w-5" />}
                            rightIcon={
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="text-dark-400 hover:text-dark-600"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            }
                            error={errors.password?.message}
                            {...register('password')}
                        />

                        {/* Password strength indicators */}
                        {password && (
                            <div className="space-y-2 rounded-lg bg-light-50 p-3 text-sm">
                                <div className="font-medium text-dark-700">{t('passwordRequirements')}</div>
                                <div className="space-y-1">
                                    <div className={`flex items-center gap-2 ${hasMinLength ? 'text-green-600' : 'text-dark-400'}`}>
                                        <div className={`h-1.5 w-1.5 rounded-full ${hasMinLength ? 'bg-green-600' : 'bg-dark-300'}`} />
                                        {t('validation.minLength')}
                                    </div>
                                    <div className={`flex items-center gap-2 ${hasUppercase ? 'text-green-600' : 'text-dark-400'}`}>
                                        <div className={`h-1.5 w-1.5 rounded-full ${hasUppercase ? 'bg-green-600' : 'bg-dark-300'}`} />
                                        {t('validation.hasUppercase')}
                                    </div>
                                    <div className={`flex items-center gap-2 ${hasLowercase ? 'text-green-600' : 'text-dark-400'}`}>
                                        <div className={`h-1.5 w-1.5 rounded-full ${hasLowercase ? 'bg-green-600' : 'bg-dark-300'}`} />
                                        {t('validation.hasLowercase')}
                                    </div>
                                    <div className={`flex items-center gap-2 ${hasNumber ? 'text-green-600' : 'text-dark-400'}`}>
                                        <div className={`h-1.5 w-1.5 rounded-full ${hasNumber ? 'bg-green-600' : 'bg-dark-300'}`} />
                                        {t('validation.hasNumber')}
                                    </div>
                                </div>
                            </div>
                        )}

                        <Input
                            label={t('confirmNewPassword')}
                            type={showConfirmPassword ? 'text' : 'password'}
                            placeholder={t('enterConfirmPassword')}
                            leftIcon={<Lock className="h-5 w-5" />}
                            rightIcon={
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="text-dark-400 hover:text-dark-600"
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            }
                            error={errors.confirmPassword?.message}
                            {...register('confirmPassword')}
                        />

                        <Button
                            type="submit"
                            className="w-full"
                            size="lg"
                            isLoading={isSubmitting}
                        >
                            {t('resetPassword')}
                        </Button>
                    </form>

                    {/* Back to login */}
                    <div className="mt-6">
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-2 text-sm text-brand-500 hover:text-brand-600"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            {t('backToLogin')}
                        </Link>
                    </div>
                </div>
            </div>

            {/* Right side - Image */}
            <div className="relative hidden flex-1 lg:block">
                <div className="absolute inset-0 bg-gradient-to-br from-brand-500 to-orange-600">
                    <div className="flex h-full items-center justify-center p-12">
                        <div className="max-w-md text-center text-white">
                            <h2 className="text-3xl font-bold">
                                {t('accountSecurity')}
                            </h2>
                            <p className="mt-4 text-lg text-brand-100">
                                {t('securityDescription')}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}


