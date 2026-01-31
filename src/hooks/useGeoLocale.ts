/**
 * useGeoLocale Hook
 * Detects user's country and suggests appropriate locale
 */

'use client';

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';

interface GeoData {
    countryCode: string | null;
    detectedLocale: string;
    detectionMethod: string;
}

interface UseGeoLocaleOptions {
    autoRedirect?: boolean; // Auto-redirect if detected locale differs
    promptUser?: boolean;   // Show prompt instead of auto-redirect
}

export function useGeoLocale(options: UseGeoLocaleOptions = {}) {
    const { autoRedirect = false, promptUser = true } = options;

    const currentLocale = useLocale();
    const pathname = usePathname();
    const router = useRouter();

    const [geoData, setGeoData] = useState<GeoData | null>(null);
    const [loading, setLoading] = useState(true);
    const [showPrompt, setShowPrompt] = useState(false);
    const [hasChecked, setHasChecked] = useState(false);

    useEffect(() => {
        // Only check once per session
        const hasPrompted = sessionStorage.getItem('geo-locale-prompted');
        if (hasPrompted) {
            setLoading(false);
            setHasChecked(true);
            return;
        }

        // Also check if user has manually set locale (via cookie)
        const hasManualLocale = document.cookie.includes('locale=');
        if (hasManualLocale) {
            setLoading(false);
            setHasChecked(true);
            sessionStorage.setItem('geo-locale-prompted', 'true');
            return;
        }

        fetchGeoData();
    }, []);

    const fetchGeoData = async () => {
        try {
            const response = await fetch('/api/geo');
            const result = await response.json();

            if (result.success) {
                setGeoData(result.data);

                const detectedLocale = result.data.detectedLocale;

                // If detected locale differs from current
                if (detectedLocale !== currentLocale) {
                    if (autoRedirect) {
                        switchLocale(detectedLocale);
                    } else if (promptUser) {
                        setShowPrompt(true);
                    }
                }
            }
        } catch (error) {
            console.error('[useGeoLocale] Failed to fetch geo data:', error);
        } finally {
            setLoading(false);
            setHasChecked(true);
        }
    };

    const switchLocale = (newLocale: string) => {
        // Mark as prompted to avoid asking again
        sessionStorage.setItem('geo-locale-prompted', 'true');

        // Set cookie for persistence
        document.cookie = `locale=${newLocale};path=/;max-age=${60 * 60 * 24 * 365}`;

        // Navigate to new locale
        const newPath = pathname.replace(`/${currentLocale}`, `/${newLocale}`);
        router.push(newPath);

        setShowPrompt(false);
    };

    const dismissPrompt = () => {
        // Mark as prompted and keep current locale
        sessionStorage.setItem('geo-locale-prompted', 'true');
        document.cookie = `locale=${currentLocale};path=/;max-age=${60 * 60 * 24 * 365}`;
        setShowPrompt(false);
    };

    return {
        geoData,
        loading,
        hasChecked,
        showPrompt,
        suggestedLocale: geoData?.detectedLocale,
        currentLocale,
        switchLocale,
        dismissPrompt,
    };
}
