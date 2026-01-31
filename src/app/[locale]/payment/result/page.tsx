/**
 * Payment Result Page
 * Xử lý kết quả thanh toán từ PayOS
 */

'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CheckCircle, XCircle, Loader2, ArrowLeft, Home } from 'lucide-react';
import Link from 'next/link';
import { billingService } from '@/services';
import { Button, Loading } from '@/components';
import { useAuthStore } from '@/stores/auth.store';

function PaymentResultContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const t = useTranslations('payment');
    const { refreshUser } = useAuthStore();

    const [status, setStatus] = useState<'loading' | 'success' | 'cancelled' | 'error'>('loading');
    const [message, setMessage] = useState('');
    const [planName, setPlanName] = useState('');

    useEffect(() => {
        const checkPaymentResult = async () => {
            // PayOS sẽ redirect với các params: orderCode, status, id, cancel
            const orderCode = searchParams.get('orderCode');
            const payosStatus = searchParams.get('status');
            const cancel = searchParams.get('cancel');
            const id = searchParams.get('id');

            // Nếu user cancel thanh toán
            if (cancel === 'true') {
                setStatus('cancelled');
                setMessage(t('cancelledMessage'));
                return;
            }

            // Nếu không có orderCode, có thể là lỗi
            if (!orderCode) {
                setStatus('error');
                setMessage(t('notFound'));
                return;
            }

            try {
                // Gọi API để verify và lấy thông tin thanh toán
                const response = await billingService.getPaymentInfo(parseInt(orderCode));

                if (response.data?.status === 'PAID' || payosStatus === 'PAID') {
                    setStatus('success');
                    setPlanName(response.data?.planName || '');
                    setMessage(t('successMessage'));

                    // Refresh user data để cập nhật plan mới
                    await refreshUser();
                } else if (payosStatus === 'CANCELLED' || response.data?.status === 'CANCELLED') {
                    setStatus('cancelled');
                    setMessage(t('cancelled'));
                } else {
                    // Pending hoặc status khác - có thể webhook chưa xử lý xong
                    // Đợi một chút rồi check lại
                    await new Promise(resolve => setTimeout(resolve, 2000));

                    // Check lại lần nữa
                    const retryResponse = await billingService.getPaymentInfo(parseInt(orderCode));

                    if (retryResponse.data?.status === 'PAID') {
                        setStatus('success');
                        setPlanName(retryResponse.data?.planName || '');
                        setMessage(t('successMessage'));
                        await refreshUser();
                    } else {
                        setStatus('error');
                        setMessage(t('cannotConfirm'));
                    }
                }
            } catch (error) {
                console.error('Error checking payment:', error);
                setStatus('error');
                setMessage(t('errorMessage'));
            }
        };

        checkPaymentResult();
    }, [searchParams, t, refreshUser]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
                {status === 'loading' && (
                    <>
                        <div className="flex justify-center mb-6">
                            <Loader2 className="h-16 w-16 text-blue-500 animate-spin" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            {t('processing')}
                        </h1>
                        <p className="text-gray-600">
                            {t('processing')}
                        </p>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <div className="flex justify-center mb-6">
                            <CheckCircle className="h-16 w-16 text-green-500" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            {t('success')}
                        </h1>
                        {planName && (
                            <p className="text-lg text-blue-600 font-semibold mb-2">
                                {t('planActivated', { plan: planName })}
                            </p>
                        )}
                        <p className="text-gray-600 mb-8">{message}</p>
                        <div className="flex flex-col gap-3">
                            <Link href="/dashboard">
                                <Button className="w-full">
                                    <Home className="mr-2 h-4 w-4" />
                                    {t('goToDashboard')}
                                </Button>
                            </Link>
                            <Link href="/dashboard/billing">
                                <Button variant="outline" className="w-full">
                                    {t('goBack')}
                                </Button>
                            </Link>
                        </div>
                    </>
                )}

                {status === 'cancelled' && (
                    <>
                        <div className="flex justify-center mb-6">
                            <XCircle className="h-16 w-16 text-yellow-500" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            {t('cancelled')}
                        </h1>
                        <p className="text-gray-600 mb-8">{message}</p>
                        <div className="flex flex-col gap-3">
                            <Link href="/dashboard/billing">
                                <Button className="w-full">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    {t('tryAgain')}
                                </Button>
                            </Link>
                            <Link href="/dashboard">
                                <Button variant="outline" className="w-full">
                                    {t('goToDashboard')}
                                </Button>
                            </Link>
                        </div>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <div className="flex justify-center mb-6">
                            <XCircle className="h-16 w-16 text-red-500" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            {t('error')}
                        </h1>
                        <p className="text-gray-600 mb-8">{message}</p>
                        <div className="flex flex-col gap-3">
                            <Link href="/dashboard/billing">
                                <Button className="w-full">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    {t('goBack')}
                                </Button>
                            </Link>
                            <Link href="/dashboard">
                                <Button variant="outline" className="w-full">
                                    {t('goToDashboard')}
                                </Button>
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default function PaymentResultPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <Loading size="lg" />
            </div>
        }>
            <PaymentResultContent />
        </Suspense>
    );
}
