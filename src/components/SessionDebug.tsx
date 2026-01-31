/**
 * Session Debug Component
 * Hiển thị thông tin session và token để debug
 * Sử dụng trong development
 */

'use client';

import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';

export default function SessionDebug() {
    const { data: session, status, update } = useSession();
    const [showDetails, setShowDetails] = useState(false);
    const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

    // Track session updates
    useEffect(() => {
        if (session) {
            setLastUpdate(new Date());
        }
    }, [session?.accessToken]);

    if (process.env.NODE_ENV !== 'development') {
        return null;
    }

    const tokenExpiry = session?.accessTokenExpires
        ? new Date(session.accessTokenExpires)
        : null;

    const isExpiring = tokenExpiry
        ? (tokenExpiry.getTime() - Date.now()) < 5 * 60 * 1000 // 5 minutes
        : false;

    const isExpired = tokenExpiry
        ? tokenExpiry.getTime() < Date.now()
        : false;

    return (
        <div className="fixed bottom-4 right-4 z-50">
            <button
                onClick={() => setShowDetails(!showDetails)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium shadow-lg transition-all ${status === 'authenticated'
                        ? isExpired
                            ? 'bg-red-500 text-white'
                            : isExpiring
                                ? 'bg-yellow-500 text-white'
                                : 'bg-green-500 text-white'
                        : 'bg-gray-500 text-white'
                    }`}
            >
                🔐 {status}
            </button>

            {showDetails && (
                <div className="absolute bottom-12 right-0 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 text-xs">
                    <h3 className="font-bold mb-2 text-gray-900 dark:text-white">Session Debug</h3>

                    <div className="space-y-2">
                        <div>
                            <span className="text-gray-500">Status:</span>
                            <span className={`ml-2 font-medium ${status === 'authenticated' ? 'text-green-600' : 'text-gray-600'
                                }`}>
                                {status}
                            </span>
                        </div>

                        {session?.user && (
                            <>
                                <div>
                                    <span className="text-gray-500">Email:</span>
                                    <span className="ml-2 text-gray-900 dark:text-white">
                                        {session.user.email}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-gray-500">Plan:</span>
                                    <span className="ml-2 text-gray-900 dark:text-white">
                                        {session.user.plan}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-gray-500">Role:</span>
                                    <span className="ml-2 text-gray-900 dark:text-white">
                                        {session.user.role}
                                    </span>
                                </div>
                            </>
                        )}

                        {session?.accessToken && (
                            <div>
                                <span className="text-gray-500">Token:</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-mono">
                                    {session.accessToken.substring(0, 20)}...
                                </span>
                            </div>
                        )}

                        {tokenExpiry && (
                            <div>
                                <span className="text-gray-500">Expires:</span>
                                <span className={`ml-2 font-medium ${isExpired
                                        ? 'text-red-600'
                                        : isExpiring
                                            ? 'text-yellow-600'
                                            : 'text-green-600'
                                    }`}>
                                    {isExpired
                                        ? 'EXPIRED'
                                        : tokenExpiry.toLocaleTimeString()}
                                </span>
                            </div>
                        )}

                        {lastUpdate && (
                            <div>
                                <span className="text-gray-500">Last Update:</span>
                                <span className="ml-2 text-gray-900 dark:text-white">
                                    {lastUpdate.toLocaleTimeString()}
                                </span>
                            </div>
                        )}

                        {session?.error && (
                            <div className="text-red-600 font-medium">
                                Error: {session.error}
                            </div>
                        )}
                    </div>

                    <div className="mt-4 flex gap-2">
                        <button
                            onClick={() => update()}
                            className="px-2 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600"
                        >
                            Refresh Session
                        </button>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-2 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600"
                        >
                            Reload Page
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
