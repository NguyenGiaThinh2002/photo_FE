/**
 * GeoLocalePrompt Component
 * Shows a prompt when user's detected country suggests a different language
 */

'use client';

import React from 'react';
import { useGeoLocale } from '@/hooks/useGeoLocale';
import { Globe, X } from 'lucide-react';

const localeNames: Record<string, { native: string; flag: string }> = {
    vi: { native: 'Tiếng Việt', flag: '🇻🇳' },
    en: { native: 'English', flag: '🇺🇸' },
};

const countryNames: Record<string, string> = {
    VN: 'Việt Nam',
    US: 'United States',
    GB: 'United Kingdom',
    AU: 'Australia',
    CA: 'Canada',
    SG: 'Singapore',
};

export function GeoLocalePrompt() {
    const {
        showPrompt,
        suggestedLocale,
        currentLocale,
        geoData,
        switchLocale,
        dismissPrompt,
    } = useGeoLocale({ promptUser: true, autoRedirect: false });

    if (!showPrompt || !suggestedLocale || suggestedLocale === currentLocale) {
        return null;
    }

    const suggested = localeNames[suggestedLocale] || { native: suggestedLocale, flag: '🌐' };
    const current = localeNames[currentLocale] || { native: currentLocale, flag: '🌐' };
    const countryName = geoData?.countryCode ? countryNames[geoData.countryCode] || geoData.countryCode : '';

    return (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-96 z-50 animate-slide-up">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-brand-500 to-orange-500 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-white">
                        <Globe className="w-5 h-5" />
                        <span className="font-semibold text-sm">
                            {currentLocale === 'vi' ? 'Phát hiện vị trí' : 'Location detected'}
                        </span>
                    </div>
                    <button
                        onClick={dismissPrompt}
                        className="text-white/80 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-4">
                    <p className="text-gray-700 dark:text-gray-300 text-sm mb-4">
                        {currentLocale === 'vi' ? (
                            <>
                                Chúng tôi phát hiện bạn đang truy cập từ <strong>{countryName || 'nước ngoài'}</strong>.
                                Bạn có muốn chuyển sang <strong>{suggested.native}</strong>?
                            </>
                        ) : (
                            <>
                                We detected you're visiting from <strong>{countryName || 'another country'}</strong>.
                                Would you like to switch to <strong>{suggested.native}</strong>?
                            </>
                        )}
                    </p>

                    {/* Buttons */}
                    <div className="flex gap-2">
                        <button
                            onClick={() => switchLocale(suggestedLocale)}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-medium text-sm transition-colors"
                        >
                            <span>{suggested.flag}</span>
                            <span>
                                {currentLocale === 'vi' ? 'Đổi sang' : 'Switch to'} {suggested.native}
                            </span>
                        </button>
                        <button
                            onClick={dismissPrompt}
                            className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-sm transition-colors flex items-center gap-2"
                        >
                            <span>{current.flag}</span>
                            <span>
                                {currentLocale === 'vi' ? 'Giữ nguyên' : 'Keep'} {current.native}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default GeoLocalePrompt;
