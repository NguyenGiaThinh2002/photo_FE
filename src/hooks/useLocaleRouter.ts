/**
 * Locale Navigation Hook
 * Hook để navigate với locale prefix
 */

'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useCallback } from 'react';

export function useLocaleRouter() {
    const router = useRouter();
    const locale = useLocale();
    const pathname = usePathname();

    const push = useCallback((path: string) => {
        // Check if path already has locale prefix
        const hasLocalePrefix = /^\/(vi|en)(\/|$)/.test(path);
        const finalPath = hasLocalePrefix ? path : `/${locale}${path.startsWith('/') ? '' : '/'}${path}`;
        router.push(finalPath);
    }, [router, locale]);

    const replace = useCallback((path: string) => {
        const hasLocalePrefix = /^\/(vi|en)(\/|$)/.test(path);
        const finalPath = hasLocalePrefix ? path : `/${locale}${path.startsWith('/') ? '' : '/'}${path}`;
        router.replace(finalPath);
    }, [router, locale]);

    const getLocalePath = useCallback((path: string) => {
        const hasLocalePrefix = /^\/(vi|en)(\/|$)/.test(path);
        return hasLocalePrefix ? path : `/${locale}${path.startsWith('/') ? '' : '/'}${path}`;
    }, [locale]);

    // Get path without locale prefix
    const getPathWithoutLocale = useCallback(() => {
        const segments = pathname.split('/');
        if (['vi', 'en'].includes(segments[1])) {
            segments.splice(1, 1);
        }
        return segments.join('/') || '/';
    }, [pathname]);

    return {
        push,
        replace,
        getLocalePath,
        getPathWithoutLocale,
        locale,
        pathname,
        router,
    };
}

export default useLocaleRouter;
