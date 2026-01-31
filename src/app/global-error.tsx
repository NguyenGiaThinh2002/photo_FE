'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error('Global error:', error);
    }, [error]);

    return (
        <html>
            <body>
                <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
                    <div className="text-center">
                        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
                            <AlertTriangle className="h-10 w-10 text-red-600" />
                        </div>

                        <h1 className="mt-6 text-2xl font-bold text-gray-900">
                            Đã xảy ra lỗi nghiêm trọng
                        </h1>

                        <p className="mt-2 text-gray-600">
                            Rất tiếc, ứng dụng gặp lỗi không mong muốn.
                        </p>

                        {error.digest && (
                            <p className="mt-2 text-xs text-gray-400">
                                Error ID: {error.digest}
                            </p>
                        )}

                        <div className="mt-8">
                            <button
                                onClick={reset}
                                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-orange-600"
                            >
                                Tải lại trang
                            </button>
                        </div>
                    </div>
                </div>
            </body>
        </html>
    );
}
