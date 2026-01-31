'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const t = useTranslations();

    useEffect(() => {
        // Log error to console in development
        console.error('Application error:', error);
    }, [error]);

    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
            <div className="text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
                    <AlertTriangle className="h-10 w-10 text-red-600" />
                </div>

                <h1 className="mt-6 text-2xl font-bold text-dark-900">
                    {t('error.title') || 'Đã xảy ra lỗi'}
                </h1>

                <p className="mt-2 text-dark-600">
                    {t('error.description') || 'Rất tiếc, đã có lỗi xảy ra. Vui lòng thử lại.'}
                </p>

                {error.digest && (
                    <p className="mt-2 text-xs text-dark-400">
                        Error ID: {error.digest}
                    </p>
                )}

                <div className="mt-8 flex items-center justify-center gap-4">
                    <button
                        onClick={reset}
                        className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600"
                    >
                        <RefreshCw className="h-4 w-4" />
                        {t('error.tryAgain') || 'Thử lại'}
                    </button>

                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 rounded-lg border border-dark-200 bg-white px-4 py-2 text-sm font-medium text-dark-700 transition-colors hover:bg-dark-50"
                    >
                        <Home className="h-4 w-4" />
                        {t('error.backHome') || 'Về trang chủ'}
                    </Link>
                </div>
            </div>
        </div>
    );
}
