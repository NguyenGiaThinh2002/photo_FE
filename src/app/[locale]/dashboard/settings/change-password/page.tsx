'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import {
    Lock,
    Eye,
    EyeOff,
    ArrowLeft,
    Check,
    Shield,
    AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';

import { Button, Input } from '@/components';
import { authService } from '@/services/auth.service';

type ChangePasswordForm = {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
};

export default function ChangePasswordPage() {
    const router = useRouter();
    const t = useTranslations('auth');

    // Validation schema with translations
    const changePasswordSchema = z
        .object({
            currentPassword: z.string().min(1, t('validation.currentPasswordRequired')),
            newPassword: z
                .string()
                .min(8, t('validation.passwordMin'))
                .regex(
                    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                    t('validation.passwordRequirements')
                ),
            confirmPassword: z.string(),
        })
        .refine((data) => data.newPassword === data.confirmPassword, {
            message: t('validation.passwordMismatch'),
            path: ['confirmPassword'],
        })
        .refine((data) => data.currentPassword !== data.newPassword, {
            message: t('validation.newPasswordDifferent'),
            path: ['newPassword'],
        });

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<ChangePasswordForm>({
        resolver: zodResolver(changePasswordSchema),
    });

    const newPassword = watch('newPassword', '');

    // Password strength indicators
    const hasMinLength = newPassword.length >= 8;
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);

    const onSubmit = async (data: ChangePasswordForm) => {
        setIsSubmitting(true);
        try {
            await authService.changePassword(data.currentPassword, data.newPassword);
            toast.success(t('changePassword.success'));
            router.push('/dashboard/settings');
        } catch (error: any) {
            const errorMessage =
                error?.response?.data?.message ||
                error?.message ||
                t('changePassword.error');
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-4xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="mb-6">
                    <Link
                        href="/dashboard/settings"
                        className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>{t('changePassword.backToSettings')}</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-xl bg-brand-100 flex items-center justify-center">
                            <Shield className="h-6 w-6 text-brand-500" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                {t('changePassword.title')}
                            </h1>
                            <p className="text-gray-500 mt-1">
                                {t('changePassword.description')}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 md:p-8">
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        {/* Current Password */}
                        <div>
                            <Input
                                label={t('changePassword.currentPassword')}
                                type={showCurrentPassword ? 'text' : 'password'}
                                placeholder={t('changePassword.enterCurrentPassword')}
                                leftIcon={<Lock className="h-5 w-5" />}
                                rightIcon={
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowCurrentPassword(!showCurrentPassword)
                                        }
                                        className="focus:outline-none"
                                    >
                                        {showCurrentPassword ? (
                                            <EyeOff className="h-5 w-5" />
                                        ) : (
                                            <Eye className="h-5 w-5" />
                                        )}
                                    </button>
                                }
                                error={errors.currentPassword?.message}
                                {...register('currentPassword')}
                            />
                        </div>

                        {/* New Password */}
                        <div>
                            <Input
                                label={t('changePassword.newPassword')}
                                type={showNewPassword ? 'text' : 'password'}
                                placeholder={t('changePassword.enterNewPassword')}
                                leftIcon={<Lock className="h-5 w-5" />}
                                rightIcon={
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowNewPassword(!showNewPassword)
                                        }
                                        className="focus:outline-none"
                                    >
                                        {showNewPassword ? (
                                            <EyeOff className="h-5 w-5" />
                                        ) : (
                                            <Eye className="h-5 w-5" />
                                        )}
                                    </button>
                                }
                                error={errors.newPassword?.message}
                                {...register('newPassword')}
                            />

                            {/* Password strength indicators */}
                            {newPassword && (
                                <div className="mt-3 space-y-1.5">
                                    <PasswordCheck
                                        passed={hasMinLength}
                                        text={t('changePassword.atLeast8Chars')}
                                    />
                                    <PasswordCheck
                                        passed={hasUppercase}
                                        text={t('changePassword.atLeast1Uppercase')}
                                    />
                                    <PasswordCheck
                                        passed={hasLowercase}
                                        text={t('changePassword.atLeast1Lowercase')}
                                    />
                                    <PasswordCheck
                                        passed={hasNumber}
                                        text={t('changePassword.atLeast1Number')}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <Input
                                label={t('changePassword.confirmNewPassword')}
                                type={showConfirmPassword ? 'text' : 'password'}
                                placeholder={t('changePassword.enterConfirmNewPassword')}
                                leftIcon={<Lock className="h-5 w-5" />}
                                rightIcon={
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowConfirmPassword(!showConfirmPassword)
                                        }
                                        className="focus:outline-none"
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
                        </div>

                        {/* Security Tips */}
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                                <AlertTriangle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                <div className="text-sm text-blue-800">
                                    <p className="font-medium mb-1">{t('changePassword.securityTips')}</p>
                                    <ul className="list-disc list-inside space-y-1 text-blue-700">
                                        <li>{t('changePassword.tip1')}</li>
                                        <li>{t('changePassword.tip2')}</li>
                                        <li>{t('changePassword.tip3')}</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-4 pt-4 border-t border-gray-200">
                            <Button
                                type="submit"
                                size="lg"
                                isLoading={isSubmitting}
                                className="flex-1 md:flex-none md:min-w-[200px]"
                            >
                                {t('changePassword.submit')}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="lg"
                                onClick={() => router.push('/dashboard/settings')}
                                disabled={isSubmitting}
                            >
                                {t('changePassword.cancel')}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

// Password check component
function PasswordCheck({ passed, text }: { passed: boolean; text: string }) {
    return (
        <div className="flex items-center gap-2 text-sm">
            <div
                className={`flex h-4 w-4 items-center justify-center rounded-full ${passed ? 'bg-green-500' : 'bg-gray-300'
                    }`}
            >
                {passed && <Check className="h-3 w-3 text-white" />}
            </div>
            <span className={passed ? 'text-green-600' : 'text-gray-500'}>
                {text}
            </span>
        </div>
    );
}


