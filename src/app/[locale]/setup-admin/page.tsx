/**
 * Setup Admin Page
 * Trang tạo tài khoản root admin (chỉ hoạt động khi chưa có admin)
 */

'use client';

import { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { signIn } from 'next-auth/react';
import { Mail, Lock, Key, Shield, Eye, EyeOff, Check, AlertCircle, ShieldCheck, Settings, UserCog } from 'lucide-react';

import { Button, Input, Logo } from '@/components';

// Validation schema
const setupAdminSchema = z.object({
    email: z.string().email('Email không hợp lệ'),
    password: z
        .string()
        .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
        .regex(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
            'Mật khẩu phải chứa chữ hoa, chữ thường và số'
        ),
    confirmPassword: z.string(),
    setupKey: z.string().min(1, 'Setup key là bắt buộc'),
}).refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
});

type SetupAdminForm = z.infer<typeof setupAdminSchema>;

export default function SetupAdminPage() {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);
    const [showSetupKey, setShowSetupKey] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [adminExists, setAdminExists] = useState<boolean | null>(null);
    const [isChecking, setIsChecking] = useState(true);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<SetupAdminForm>({
        resolver: zodResolver(setupAdminSchema),
    });

    const password = watch('password', '');

    // Password strength indicators
    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    // Kiểm tra xem đã có admin chưa
    useEffect(() => {
        const checkAdmin = async () => {
            try {
                const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
                const response = await fetch(`${API_URL}/api/auth/check-admin`);
                const result = await response.json();

                if (result.success) {
                    setAdminExists(result.data.adminExists);
                }
            } catch (error) {
                console.error('Error checking admin:', error);
            } finally {
                setIsChecking(false);
            }
        };

        checkAdmin();
    }, []);

    const onSubmit = async (data: SetupAdminForm) => {
        startTransition(async () => {
            try {
                const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

                const response = await fetch(`${API_URL}/api/auth/setup-admin`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: data.email,
                        password: data.password,
                        setupKey: data.setupKey,
                    }),
                });

                const result = await response.json();

                if (!response.ok) {
                    toast.error(result.message || 'Tạo admin thất bại');
                    return;
                }

                toast.success('Tạo tài khoản admin thành công!');

                // Auto login after setup
                await signIn('credentials', {
                    email: data.email,
                    password: data.password,
                    redirect: true,
                    callbackUrl: '/admin',
                });
            } catch (error) {
                toast.error('Đã xảy ra lỗi. Vui lòng thử lại');
            }
        });
    };

    // Loading state
    if (isChecking) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-dark-50 to-dark-100">
                <div className="text-center">
                    <div className="animate-spin h-8 w-8 border-4 border-brand-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-dark-600">Đang kiểm tra...</p>
                </div>
            </div>
        );
    }

    // Admin đã tồn tại
    if (adminExists) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-dark-50 to-dark-100 px-4">
                <div className="w-full max-w-md text-center">
                    <div className="bg-white rounded-2xl shadow-xl p-8">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 mx-auto mb-4">
                            <AlertCircle className="h-8 w-8 text-amber-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-dark-900 mb-2">
                            Admin đã tồn tại
                        </h2>
                        <p className="text-dark-600 mb-6">
                            Hệ thống đã có tài khoản admin. Vui lòng đăng nhập để tiếp tục.
                        </p>
                        <Button
                            onClick={() => router.push('/login')}
                            className="w-full"
                        >
                            Đi đến trang đăng nhập
                        </Button>
                    </div>
                </div>
            </div>
        );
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
                        Thiết lập Admin
                    </h2>
                    <p className="mt-2 text-sm text-dark-600">
                        Tạo tài khoản quản trị viên đầu tiên cho hệ thống
                    </p>

                    {/* Info Banner */}
                    <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex gap-3">
                            <AlertCircle className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                            <div className="text-sm text-blue-700">
                                <p className="font-medium mb-1">Lưu ý bảo mật</p>
                                <p>Khóa cấu hình (Setup Key) do người sở hữu trực tiếp quản lý và chịu trách nhiệm bảo mật.</p>

                            </div>
                        </div>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
                        <Input
                            label="Email"
                            type="email"
                            placeholder="admin@example.com"
                            leftIcon={<Mail className="h-5 w-5" />}
                            error={errors.email?.message}
                            {...register('email')}
                        />

                        <div>
                            <Input
                                label="Mật khẩu"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="••••••••"
                                leftIcon={<Lock className="h-5 w-5" />}
                                rightIcon={
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="focus:outline-none"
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
                                <div className="mt-3 space-y-1.5">
                                    <PasswordCheck
                                        passed={hasMinLength}
                                        text="Ít nhất 8 ký tự"
                                    />
                                    <PasswordCheck
                                        passed={hasUppercase}
                                        text="Có ít nhất 1 chữ hoa"
                                    />
                                    <PasswordCheck
                                        passed={hasLowercase}
                                        text="Có ít nhất 1 chữ thường"
                                    />
                                    <PasswordCheck
                                        passed={hasNumber}
                                        text="Có ít nhất 1 số"
                                    />
                                </div>
                            )}
                        </div>

                        <Input
                            label="Xác nhận mật khẩu"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            leftIcon={<Lock className="h-5 w-5" />}
                            error={errors.confirmPassword?.message}
                            {...register('confirmPassword')}
                        />

                        <Input
                            label="Setup Key"
                            type={showSetupKey ? 'text' : 'password'}
                            placeholder="Nhập setup key"
                            leftIcon={<Key className="h-5 w-5" />}
                            rightIcon={
                                <button
                                    type="button"
                                    onClick={() => setShowSetupKey(!showSetupKey)}
                                    className="focus:outline-none"
                                >
                                    {showSetupKey ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            }
                            error={errors.setupKey?.message}
                            {...register('setupKey')}
                        />

                        <Button
                            type="submit"
                            className="w-full"
                            size="lg"
                            isLoading={isPending}
                        >
                            <Shield className="h-5 w-5 mr-2" />
                            Tạo tài khoản Admin
                        </Button>
                    </form>

                    {/* Back to login */}
                    <div className="mt-6 text-center">
                        <Link
                            href="/login"
                            className="text-sm text-brand-500 hover:text-brand-600 font-medium"
                        >
                            ← Quay lại trang đăng nhập
                        </Link>
                    </div>
                </div>
            </div>

            {/* Right side - Image */}
            <div className="relative hidden flex-1 lg:block">
                <div className="absolute inset-0 bg-gradient-to-br from-brand-500 to-orange-600">
                    <div className="flex h-full items-center justify-center p-12">
                        <div className="max-w-md text-center text-white">
                            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/20 mx-auto mb-6">
                                <ShieldCheck className="h-10 w-10" />
                            </div>
                            <h2 className="text-3xl font-bold">
                                Thiết lập hệ thống
                            </h2>
                            <p className="mt-4 text-lg text-brand-100">
                                Tạo tài khoản quản trị viên để bắt đầu quản lý nền tảng AI của bạn.
                            </p>
                            <div className="mt-8 space-y-4 text-left">
                                {[
                                    { icon: UserCog, text: 'Quản lý người dùng' },
                                    { icon: Settings, text: 'Cấu hình hệ thống' },
                                    { icon: ShieldCheck, text: 'Bảo mật toàn diện' },
                                ].map((feature, index) => (
                                    <div key={index} className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
                                            <feature.icon className="h-4 w-4" />
                                        </div>
                                        <span>{feature.text}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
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
            <div
                className={`flex h-4 w-4 items-center justify-center rounded-full ${passed ? 'bg-green-500' : 'bg-dark-300'
                    }`}
            >
                {passed && <Check className="h-3 w-3 text-white" />}
            </div>
            <span className={passed ? 'text-green-600' : 'text-dark-500'}>{text}</span>
        </div>
    );
}
