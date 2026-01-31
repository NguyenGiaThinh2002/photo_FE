/**
 * Locale Layout
 * Layout cho các trang có locale prefix
 */

import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { locales, type Locale } from '@/i18n/request';
import GeoLocalePrompt from '@/components/GeoLocalePrompt';

type Props = {
    children: React.ReactNode;
    params: { locale: string };
};

// Force dynamic rendering to ensure locale is read from URL on each request
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export function generateStaticParams() {
    return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
    const { locale } = params;

    // Validate locale
    if (!locales.includes(locale as Locale)) {
        notFound();
    }

    // Enable static rendering - MUST be called before getMessages
    setRequestLocale(locale);

    // Get messages for the locale - getMessages() uses the locale from setRequestLocale()
    const messages = await getMessages();

    // Debug logging in development
    if (process.env.NODE_ENV === 'development') {
        console.log('[LocaleLayout] Locale from params:', locale);
        console.log('[LocaleLayout] Messages keys sample:', Object.keys(messages).slice(0, 5));
        console.log('[LocaleLayout] Dashboard title (en should be "Dashboard", vi should be "Bảng điều khiển"):', (messages as any)?.dashboard?.title);
        console.log('[LocaleLayout] Nav dashboard:', (messages as any)?.nav?.dashboard);
        console.log('[LocaleLayout] Admin Dashboard title (en="Admin Dashboard", vi="Trang quản trị"):', (messages as any)?.admin?.dashboard?.title);
    }

    return (
        <NextIntlClientProvider key={locale} locale={locale} messages={messages}>
            {children}
            <GeoLocalePrompt />
        </NextIntlClientProvider>
    );
}
