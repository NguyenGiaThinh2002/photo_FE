/**
 * i18n Configuration
 * Cấu hình đa ngôn ngữ với next-intl (URL-based routing)
 */

import { getRequestConfig } from 'next-intl/server';

export const locales = ['vi', 'en'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'vi';

export const localeNames: Record<Locale, string> = {
    vi: 'Tiếng Việt',
    en: 'English',
};

export default getRequestConfig(async ({ requestLocale }) => {
    // In next-intl v4+, requestLocale is a Promise that resolves to the locale
    // With App Router [locale] segment, locale comes from URL automatically
    const locale = await requestLocale;
    
    // Validate locale
    if (!locale || !locales.includes(locale as Locale)) {
        console.warn(`[i18n] Invalid locale "${locale}", using default "${defaultLocale}"`);
    }

    const validLocale = locale && locales.includes(locale as Locale)
        ? (locale as Locale)
        : defaultLocale;

    // Debug log
    if (process.env.NODE_ENV === 'development') {
        console.log('[i18n] Requested locale:', locale, 'Using:', validLocale);
    }

    // Dynamically import messages - this ensures fresh messages on each request
    const messages = (await import(`./messages/${validLocale}.json`)).default;

    return {
        locale: validLocale,
        messages,
    };
});
