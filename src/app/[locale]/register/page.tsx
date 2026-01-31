/**
 * Register Page - Modern Design with Email Verification
 */

'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Mail, Lock, Eye, EyeOff, Check, ArrowLeft, RefreshCw, ArrowRight, Sparkles, Zap, Shield } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { signIn } from 'next-auth/react';

import { LanguageSwitcher, Link, Logo } from '@/components';
import { authService } from '@/services/auth.service';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';

type RegistrationStep = 'email' | 'verification' | 'password';

const MAX_VERIFICATION_ATTEMPTS = 5;
const CODE_EXPIRY_SECONDS = 300; // 5 phút

export default function RegisterPage() {
    const router = useRouter();
    const locale = useLocale();
    const t = useTranslations();

    const [step, setStep] = useState<RegistrationStep>('email');
    const [email, setEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const [googleEmail, setGoogleEmail] = useState('');

    // Verification state
    const [countdown, setCountdown] = useState(0);
    const [attempts, setAttempts] = useState(0);
    const [isVerifying, setIsVerifying] = useState(false);

    // Countdown timer effect
    useEffect(() => {
        if (countdown > 0) {
            const timer = setInterval(() => {
                setCountdown(prev => prev - 1);
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [countdown]);

    // Email validation schema
    const emailSchema = z.object({
        email: z.string().email(t('auth.validation.emailInvalid')),
    });

    // Verification code schema
    const codeSchema = z.object({
        code: z.string().length(6, 'Mã xác thực phải có 6 chữ số').regex(/^\d{6}$/, 'Mã xác thực phải là số'),
    });

    // Password schema
    const passwordSchema = z
        .object({
            password: z
                .string()
                .min(8, t('auth.validation.passwordMin'))
                .regex(
                    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                    t('auth.validation.passwordRequirements')
                ),
            confirmPassword: z.string(),
        })
        .refine((data) => data.password === data.confirmPassword, {
            message: t('auth.validation.passwordMismatch'),
            path: ['confirmPassword'],
        });

    type EmailForm = z.infer<typeof emailSchema>;
    type CodeForm = z.infer<typeof codeSchema>;
    type PasswordForm = z.infer<typeof passwordSchema>;

    const emailForm = useForm<EmailForm>({
        resolver: zodResolver(emailSchema),
    });

    const codeForm = useForm<CodeForm>({
        resolver: zodResolver(codeSchema),
    });

    const passwordForm = useForm<PasswordForm>({
        resolver: zodResolver(passwordSchema),
    });

    const password = passwordForm.watch('password', '');

    // Password strength indicators
    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    // Check if can resend code
    const canResendCode = countdown === 0;
    const isMaxAttemptsReached = attempts >= MAX_VERIFICATION_ATTEMPTS;

    // Step 1: Send verification code
    const onEmailSubmit = async (data: EmailForm) => {
        startTransition(async () => {
            try {
                await authService.sendVerificationCode(data.email);
                setEmail(data.email);
                setStep('verification');
                setCountdown(CODE_EXPIRY_SECONDS);
                setAttempts(0);
                toast.success('Mã xác thực đã được gửi đến email của bạn');
            } catch (error: any) {
                // Kiểm tra nếu là lỗi Conflict (409) - email đã được đăng ký
                if (error.response?.status === 409) {
                    toast.error(error.response?.data?.error?.message || 'Email đã được đăng ký. Vui lòng đăng nhập thay vì đăng ký mới.');
                } else {
                    toast.error(error.response?.data?.error?.message || error.response?.data?.message || 'Không thể gửi mã xác thực. Vui lòng thử lại');
                }
            }
        });
    };

    // Resend verification code
    const handleResendCode = async () => {
        if (!canResendCode || isPending) return;

        // For Google signup, user needs to start over (can't resend without new idToken)
        if (googleEmail) {
            toast.error('Vui lòng quay lại và đăng ký lại bằng Google để nhận mã mới');
            setStep('email');
            setGoogleEmail('');
            setEmail('');
            return;
        }

        startTransition(async () => {
            try {
                await authService.sendVerificationCode(email);
                setCountdown(CODE_EXPIRY_SECONDS);
                setAttempts(0);
                codeForm.reset();
                toast.success('Mã xác thực mới đã được gửi');
            } catch (error: any) {
                toast.error(error.response?.data?.message || 'Không thể gửi lại mã xác thực');
            }
        });
    };

    // Step 2: Verify code
    const onCodeSubmit = async (data: CodeForm) => {
        if (isMaxAttemptsReached) {
            toast.error('Bạn đã nhập sai quá nhiều lần. Vui lòng gửi lại mã mới.');
            return;
        }

        setIsVerifying(true);
        try {
            // Use different verification endpoint based on signup method
            const result = googleEmail
                ? await authService.verifyGoogleSignupCode(googleEmail, data.code)
                : await authService.verifyCode(email, data.code);

            if (result.success && result.data.verified) {
                setVerificationCode(data.code);
                setStep('password');
                toast.success('Xác thực thành công!');
            } else {
                setAttempts(prev => prev + 1);
                toast.error('Mã xác thực không hợp lệ');
            }
        } catch (error: any) {
            setAttempts(prev => prev + 1);
            const remainingAttempts = MAX_VERIFICATION_ATTEMPTS - (attempts + 1);
            if (remainingAttempts > 0) {
                toast.error(`Mã xác thực không hợp lệ. Còn ${remainingAttempts} lần thử.`);
            } else {
                toast.error('Bạn đã nhập sai quá nhiều lần. Vui lòng gửi lại mã mới.');
            }
        } finally {
            setIsVerifying(false);
        }
    };

    // Step 3: Complete registration with password
    const onPasswordSubmit = async (data: PasswordForm) => {
        // If Google signup, use different completion flow
        if (googleEmail) {
            completeGoogleSignup(data.password);
            return;
        }

        startTransition(async () => {
            try {
                // Sử dụng register endpoint thông thường
                await authService.register({ email, password: data.password });
                toast.success(t('auth.registerSuccess'));

                // Auto login using NextAuth
                const result = await signIn('credentials', {
                    email,
                    password: data.password,
                    redirect: false,
                });

                if (result?.ok) {
                    router.push('/dashboard');
                    router.refresh();
                } else {
                    router.push('/login');
                }
            } catch (error: any) {
                // Kiểm tra nếu là lỗi Conflict (409) - email đã được đăng ký
                if (error.response?.status === 409) {
                    toast.error(error.response?.data?.error?.message || 'Email đã được đăng ký. Vui lòng đăng nhập thay vì đăng ký mới.');
                    setStep('email');
                    emailForm.reset();
                } else {
                    toast.error(error.response?.data?.error?.message || error.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại');
                    if (error.response?.status === 401 || error.response?.status === 400) {
                        setStep('verification');
                        codeForm.reset();
                    }
                }
            }
        });
    };

    // Google Sign-up flow
    const handleGoogleSignup = async (idToken: string) => {
        setIsGoogleLoading(true);
        try {
            // Gọi Google auth với isRegister=true để kiểm tra tài khoản đã tồn tại chưa
            const result = await authService.googleLogin(idToken, true);

            // Nếu thành công và chưa có user, tiếp tục flow đăng ký
            // (Có thể cần thêm logic gửi verification code ở đây nếu cần)
            toast.success('Đăng ký bằng Google thành công');

            // Auto login
            const signInResult = await signIn('credentials', {
                email: result.data.user.email,
                redirect: false,
            });

            if (signInResult?.ok) {
                router.push(`/${locale}`);
                router.refresh();
            } else {
                router.push(`/${locale}/login`);
            }
        } catch (error: any) {
            // Kiểm tra nếu là lỗi Conflict (409) - email đã được đăng ký
            if (error.response?.status === 409) {
                toast.error(error.response?.data?.error?.message || 'Email đã được đăng ký. Vui lòng đăng nhập thay vì đăng ký mới.');
            } else {
                toast.error(error.response?.data?.error?.message || error.response?.data?.message || 'Không thể đăng ký bằng Google');
            }
        } finally {
            setIsGoogleLoading(false);
        }
    };

    // Complete Google signup
    const completeGoogleSignup = async (password: string) => {
        startTransition(async () => {
            try {
                // Sử dụng register endpoint với email từ Google
                await authService.register({ email: googleEmail, password });
                toast.success('Đăng ký bằng Google thành công');

                // Auto login using NextAuth
                const result = await signIn('credentials', {
                    email: googleEmail,
                    password,
                    redirect: false,
                });

                if (result?.ok) {
                    router.push(`/${locale}`);
                    router.refresh();
                } else {
                    router.push(`/${locale}/login`);
                }
            } catch (error: any) {
                // Kiểm tra nếu là lỗi Conflict (409) - email đã được đăng ký
                if (error.response?.status === 409) {
                    toast.error(error.response?.data?.error?.message || 'Email đã được đăng ký. Vui lòng đăng nhập thay vì đăng ký mới.');
                    setStep('email');
                    setGoogleEmail('');
                    emailForm.reset();
                } else {
                    toast.error(error.response?.data?.error?.message || error.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại');
                    if (error.response?.status === 401 || error.response?.status === 400) {
                        setStep('verification');
                        codeForm.reset();
                    }
                }
            }
        });
    };

    const handleBack = () => {
        if (step === 'verification') {
            setStep('email');
            setEmail('');
            setGoogleEmail('');
            setVerificationCode('');
            setCountdown(0);
            setAttempts(0);
            codeForm.reset();
        } else if (step === 'password') {
            setStep('verification');
            setVerificationCode('');
            passwordForm.reset();
        }
    };

    const features = [
        { icon: Sparkles, text: 'Trò chuyện AI thông minh' },
        { icon: Zap, text: 'Tạo hình ảnh chất lượng cao' },
        { icon: Shield, text: 'Bảo mật dữ liệu tuyệt đối' },
    ];

    return (
        <div className="min-h-screen flex">
            {/* Left Panel - Branding */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-30">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/30 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2" />
                    <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-500/20 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2" />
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
                            Bắt đầu hành trình
                            <span className="block text-brand-400">AI của bạn</span>
                        </h1>
                        <p className="mt-6 text-lg text-slate-400 leading-relaxed">
                            Đăng ký miễn phí và khám phá các tính năng AI mạnh mẽ. Không cần thẻ tín dụng.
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
                        {/* Step 1: Email */}
                        {step === 'email' && (
                            <>
                                {/* Header */}
                                <div className="text-center mb-8">
                                    <h2 className="text-2xl font-bold text-slate-900">
                                        Tạo tài khoản mới
                                    </h2>
                                    <p className="mt-2 text-slate-600">
                                        Đăng ký để bắt đầu sử dụng Appvip
                                    </p>
                                </div>

                                {/* Email Form */}
                                <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-5">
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
                                                {...emailForm.register('email')}
                                            />
                                        </div>
                                        {emailForm.formState.errors.email && (
                                            <p className="mt-2 text-sm text-red-500">{emailForm.formState.errors.email.message}</p>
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
                                                <span>Đang gửi...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>Tiếp tục</span>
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
                                        <span className="bg-white px-4 text-sm text-slate-500">hoặc</span>
                                    </div>
                                </div>

                                {/* Google Button */}
                                <GoogleSignInButton
                                    onSuccess={handleGoogleSignup}
                                    onError={(error) => toast.error(error)}
                                    disabled={isGoogleLoading || isPending}
                                    isLoading={isGoogleLoading}
                                    text="Đăng ký với Google"
                                />

                                {/* Login Link */}
                                <p className="mt-8 text-center text-slate-600">
                                    Đã có tài khoản?{' '}
                                    <Link href="/login" className="text-brand-600 hover:text-brand-700 font-semibold">
                                        Đăng nhập
                                    </Link>
                                </p>
                            </>
                        )}

                        {/* Step 2: Verification Code */}
                        {step === 'verification' && (
                            <>
                                {/* Back Button */}
                                <button
                                    type="button"
                                    onClick={handleBack}
                                    className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6 transition-colors"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    <span className="text-sm font-medium">Quay lại</span>
                                </button>

                                {/* Header */}
                                <div className="text-center mb-8">
                                    <h2 className="text-2xl font-bold text-slate-900">
                                        Xác thực email
                                    </h2>
                                    <p className="mt-2 text-slate-600">
                                        Nhập mã 6 số đã gửi đến <span className="font-medium text-slate-900">{email}</span>
                                    </p>
                                </div>

                                {/* Timer & Resend */}
                                <div className="mb-6 p-4 bg-slate-50 rounded-xl">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-slate-600">
                                            {countdown > 0 ? (
                                                <>Mã còn hiệu lực trong <span className="font-semibold text-slate-900">{countdown}s</span></>
                                            ) : (
                                                <span className="text-amber-600">Mã đã hết hạn</span>
                                            )}
                                        </span>
                                        {countdown === 0 && (
                                            <button
                                                type="button"
                                                onClick={handleResendCode}
                                                disabled={isPending}
                                                className="flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50"
                                            >
                                                <RefreshCw className={`h-4 w-4 ${isPending ? 'animate-spin' : ''}`} />
                                                Gửi lại
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Attempts Warning */}
                                {attempts > 0 && (
                                    <div className={`mb-6 p-4 rounded-xl text-sm ${isMaxAttemptsReached ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                                        {isMaxAttemptsReached ? (
                                            <p className="font-medium">Bạn đã nhập sai quá nhiều lần. Vui lòng gửi lại mã mới.</p>
                                        ) : (
                                            <p>Còn <span className="font-semibold">{MAX_VERIFICATION_ATTEMPTS - attempts}</span> lần thử</p>
                                        )}
                                    </div>
                                )}

                                {/* Code Form */}
                                <form onSubmit={codeForm.handleSubmit(onCodeSubmit)} className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                            Mã xác thực
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="000000"
                                            maxLength={6}
                                            value={codeForm.watch('code') || ''}
                                            onChange={(e) => {
                                                const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                                                codeForm.setValue('code', value);
                                            }}
                                            disabled={isMaxAttemptsReached}
                                            className="w-full h-14 text-center text-2xl font-semibold tracking-[0.5em] rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent focus:bg-white transition-all disabled:opacity-50"
                                        />
                                        {codeForm.formState.errors.code && (
                                            <p className="mt-2 text-sm text-red-500">{codeForm.formState.errors.code.message}</p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isVerifying || isMaxAttemptsReached || countdown === 0}
                                        className="w-full h-12 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                                    >
                                        {isVerifying ? (
                                            <>
                                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                                <span>Đang xác thực...</span>
                                            </>
                                        ) : (
                                            <span>Xác thực</span>
                                        )}
                                    </button>

                                    {/* Resend button when max attempts reached */}
                                    {isMaxAttemptsReached && countdown === 0 && (
                                        <button
                                            type="button"
                                            onClick={handleResendCode}
                                            disabled={isPending}
                                            className="w-full h-12 rounded-xl border-2 border-brand-500 text-brand-600 font-semibold hover:bg-brand-50 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                                        >
                                            <RefreshCw className={`h-5 w-5 ${isPending ? 'animate-spin' : ''}`} />
                                            <span>Gửi lại mã xác thực</span>
                                        </button>
                                    )}
                                </form>
                            </>
                        )}

                        {/* Step 3: Password */}
                        {step === 'password' && (
                            <>
                                {/* Back Button */}
                                <button
                                    type="button"
                                    onClick={handleBack}
                                    className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6 transition-colors"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    <span className="text-sm font-medium">Quay lại</span>
                                </button>

                                {/* Header */}
                                <div className="text-center mb-8">
                                    <h2 className="text-2xl font-bold text-slate-900">
                                        Tạo mật khẩu
                                    </h2>
                                    <p className="mt-2 text-slate-600">
                                        Bước cuối cùng để hoàn tất đăng ký
                                    </p>
                                </div>

                                {/* Password Form */}
                                <form onSubmit={passwordForm.handleSubmit((data) => {
                                    if (googleEmail) {
                                        completeGoogleSignup(data.password);
                                    } else {
                                        onPasswordSubmit(data);
                                    }
                                })} className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                            Mật khẩu
                                        </label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                placeholder="••••••••"
                                                className="w-full h-12 pl-12 pr-12 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent focus:bg-white transition-all"
                                                {...passwordForm.register('password')}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                            >
                                                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                            </button>
                                        </div>
                                        {passwordForm.formState.errors.password && (
                                            <p className="mt-2 text-sm text-red-500">{passwordForm.formState.errors.password.message}</p>
                                        )}

                                        {/* Password Strength */}
                                        {password && (
                                            <div className="mt-4 grid grid-cols-2 gap-2">
                                                <PasswordCheck passed={hasMinLength} text="Ít nhất 8 ký tự" />
                                                <PasswordCheck passed={hasUppercase} text="1 chữ hoa" />
                                                <PasswordCheck passed={hasLowercase} text="1 chữ thường" />
                                                <PasswordCheck passed={hasNumber} text="1 số" />
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                            Xác nhận mật khẩu
                                        </label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                placeholder="••••••••"
                                                className="w-full h-12 pl-12 pr-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent focus:bg-white transition-all"
                                                {...passwordForm.register('confirmPassword')}
                                            />
                                        </div>
                                        {passwordForm.formState.errors.confirmPassword && (
                                            <p className="mt-2 text-sm text-red-500">{passwordForm.formState.errors.confirmPassword.message}</p>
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
                                                <span>Đang xử lý...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>Hoàn tất đăng ký</span>
                                                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                            </>
                                        )}
                                    </button>
                                </form>
                            </>
                        )}

                        {/* Terms - Show on all steps */}
                        <p className="mt-8 text-center text-xs text-slate-500">
                            Bằng việc đăng ký, bạn đồng ý với{' '}
                            <Link href="/terms" className="text-slate-700 hover:underline">
                                Điều khoản dịch vụ
                            </Link>
                            {' '}và{' '}
                            <Link href="/privacy" className="text-slate-700 hover:underline">
                                Chính sách bảo mật
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Password check component
function PasswordCheck({ passed, text }: { passed: boolean; text: string }) {
    return (
        <div className="flex items-center gap-2 text-sm">
            <div className={`flex h-4 w-4 items-center justify-center rounded-full transition-colors ${passed ? 'bg-green-500' : 'bg-slate-200'}`}>
                {passed && <Check className="h-3 w-3 text-white" />}
            </div>
            <span className={`transition-colors ${passed ? 'text-green-600' : 'text-slate-500'}`}>{text}</span>
        </div>
    );
}
