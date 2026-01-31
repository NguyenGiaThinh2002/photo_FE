/**
 * Geo-Locale Test Page
 * Page to test IP-based locale detection
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { Globe, MapPin, Languages, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import { useGeoLocale } from '@/hooks/useGeoLocale';

interface GeoInfo {
    countryCode: string | null;
    detectedLocale: string;
    detectionMethod: string;
    clientIP?: string;
}

export default function TestGeoPage() {
    const currentLocale = useLocale();
    const [geoInfo, setGeoInfo] = useState<GeoInfo | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [headers, setHeaders] = useState<Record<string, string>>({});

    const {
        geoData,
        loading: hookLoading,
        showPrompt,
        suggestedLocale,
    } = useGeoLocale({ promptUser: false });

    useEffect(() => {
        fetchGeoInfo();
        fetchHeaders();
    }, []);

    const fetchGeoInfo = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('/api/geo');
            const data = await response.json();

            if (data.success) {
                setGeoInfo(data.data);
            } else {
                setError('Failed to fetch geo info');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setLoading(false);
        }
    };

    const fetchHeaders = async () => {
        try {
            const response = await fetch('/api/test-headers');
            if (response.ok) {
                const data = await response.json();
                setHeaders(data.headers || {});
            }
        } catch (err) {
            console.error('Failed to fetch headers:', err);
        }
    };

    const simulateCountry = async (countryCode: string) => {
        setLoading(true);
        try {
            // This would require backend support to set test headers
            alert(`Simulation not implemented. In production, CDN sets geo headers automatically.\nTry deploying to Vercel/Cloudflare to test.`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 sm:p-8">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
                    <div className="flex items-center gap-3 mb-2">
                        <Globe className="w-8 h-8 text-brand-500" />
                        <h1 className="text-2xl font-bold text-gray-900">Geo-Locale Detection Test</h1>
                    </div>
                    <p className="text-gray-600">
                        Test IP-based automatic language detection
                    </p>
                </div>

                {/* Current Status */}
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Languages className="w-5 h-5 text-purple-500" />
                        Current Status
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 bg-purple-50 rounded-xl">
                            <div className="text-sm text-gray-600 mb-1">Current Locale</div>
                            <div className="text-2xl font-bold text-purple-600">{currentLocale}</div>
                        </div>

                        <div className="p-4 bg-blue-50 rounded-xl">
                            <div className="text-sm text-gray-600 mb-1">Suggested Locale</div>
                            <div className="text-2xl font-bold text-blue-600">
                                {suggestedLocale || 'N/A'}
                            </div>
                        </div>
                    </div>

                    {showPrompt && (
                        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-yellow-600" />
                            <span className="text-sm text-yellow-800">
                                Prompt would be shown (disabled for testing)
                            </span>
                        </div>
                    )}
                </div>

                {/* Geo Detection Results */}
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-green-500" />
                            Geo Detection Results
                        </h2>
                        <button
                            onClick={fetchGeoInfo}
                            disabled={loading}
                            className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                            Refresh
                        </button>
                    </div>

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                            <XCircle className="w-5 h-5 text-red-600" />
                            <span className="text-sm text-red-800">{error}</span>
                        </div>
                    )}

                    {geoInfo && (
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <div className="text-xs text-gray-500 mb-1">Country Code</div>
                                    <div className="text-lg font-semibold text-gray-900">
                                        {geoInfo.countryCode || 'Not detected'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-gray-500 mb-1">Detected Locale</div>
                                    <div className="text-lg font-semibold text-gray-900">
                                        {geoInfo.detectedLocale}
                                    </div>
                                </div>
                            </div>

                            <div>
                                <div className="text-xs text-gray-500 mb-1">Detection Method</div>
                                <div className="text-sm font-mono bg-gray-100 px-3 py-2 rounded">
                                    {geoInfo.detectionMethod}
                                </div>
                            </div>

                            {geoInfo.clientIP && (
                                <div>
                                    <div className="text-xs text-gray-500 mb-1">Client IP (Dev only)</div>
                                    <div className="text-sm font-mono bg-gray-100 px-3 py-2 rounded">
                                        {geoInfo.clientIP}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Request Headers */}
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                        Geo Headers (from CDN)
                    </h2>

                    <div className="space-y-2">
                        {Object.keys(headers).length === 0 ? (
                            <div className="text-sm text-gray-500 italic">
                                No geo headers detected. Deploy to Vercel/Cloudflare to see geo headers.
                            </div>
                        ) : (
                            Object.entries(headers)
                                .filter(([key]) =>
                                    key.includes('country') ||
                                    key.includes('geo') ||
                                    key.includes('cf-') ||
                                    key.includes('vercel')
                                )
                                .map(([key, value]) => (
                                    <div key={key} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                                        <code className="text-xs text-gray-600">{key}</code>
                                        <code className="text-xs font-semibold text-gray-900">{value}</code>
                                    </div>
                                ))
                        )}
                    </div>
                </div>

                {/* Test Country Codes */}
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                        Test Different Countries
                    </h2>
                    <p className="text-sm text-gray-600 mb-4">
                        These would work in production with CDN geo headers:
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                            { code: 'VN', name: 'Vietnam', locale: 'vi', flag: '🇻🇳' },
                            { code: 'US', name: 'USA', locale: 'en', flag: '🇺🇸' },
                            { code: 'GB', name: 'UK', locale: 'en', flag: '🇬🇧' },
                            { code: 'SG', name: 'Singapore', locale: 'en', flag: '🇸🇬' },
                        ].map((country) => (
                            <button
                                key={country.code}
                                onClick={() => simulateCountry(country.code)}
                                className="p-3 bg-gray-50 hover:bg-gray-100 rounded-lg text-left transition-colors border border-gray-200"
                            >
                                <div className="text-2xl mb-1">{country.flag}</div>
                                <div className="text-xs font-semibold text-gray-900">{country.name}</div>
                                <div className="text-xs text-gray-500">→ {country.locale}</div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* How It Works */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl shadow-lg p-6 border border-blue-200">
                    <h2 className="text-lg font-semibold text-gray-900 mb-3">
                        🔍 How It Works
                    </h2>
                    <div className="space-y-2 text-sm text-gray-700">
                        <p>1. <strong>CDN Detection</strong>: Cloudflare/Vercel automatically adds geo headers (cf-ipcountry, x-vercel-ip-country)</p>
                        <p>2. <strong>Middleware</strong>: Reads headers and maps country → locale (VN→vi, US→en, etc.)</p>
                        <p>3. <strong>Auto-redirect</strong>: First visit redirects to detected locale</p>
                        <p>4. <strong>Smart Prompt</strong>: If locale differs, shows prompt to switch</p>
                        <p>5. <strong>Persistence</strong>: User choice saved in cookie for future visits</p>
                    </div>

                    <div className="mt-4 p-3 bg-white rounded-lg border border-blue-200">
                        <div className="text-xs font-semibold text-gray-700 mb-1">Priority Order:</div>
                        <code className="text-xs text-gray-600">
                            Cookie → IP Geo → Accept-Language → Default (vi)
                        </code>
                    </div>
                </div>
            </div>
        </div>
    );
}
