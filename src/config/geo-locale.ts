/**
 * Geo-Locale Configuration
 * Mapping country codes to locales for auto-language detection based on IP
 */

import { Locale } from '@/i18n/request';

// Country code to locale mapping
// ISO 3166-1 alpha-2 country codes → supported locales
export const countryToLocale: Record<string, Locale> = {
    // Vietnamese-speaking
    VN: 'vi', // Vietnam

    // English-speaking countries
    US: 'en', // United States
    GB: 'en', // United Kingdom
    AU: 'en', // Australia
    CA: 'en', // Canada
    NZ: 'en', // New Zealand
    IE: 'en', // Ireland
    SG: 'en', // Singapore
    PH: 'en', // Philippines
    MY: 'en', // Malaysia
    IN: 'en', // India
    ZA: 'en', // South Africa

    // Default to English for other countries
    // (Vietnamese users will be detected as VN)
};

// Default locale when country can't be determined
export const defaultGeoLocale: Locale = 'en';

// Get locale from country code
export function getLocaleFromCountry(countryCode: string | null | undefined): Locale {
    if (!countryCode) return defaultGeoLocale;

    const upperCode = countryCode.toUpperCase();
    return countryToLocale[upperCode] || defaultGeoLocale;
}

// Headers that may contain geo information (set by CDN/proxy)
export const GEO_HEADERS = {
    // Cloudflare
    CF_IPCOUNTRY: 'cf-ipcountry',

    // Vercel
    VERCEL_IP_COUNTRY: 'x-vercel-ip-country',

    // Generic / Nginx GeoIP
    GEOIP_COUNTRY_CODE: 'x-geoip-country-code',
    X_COUNTRY_CODE: 'x-country-code',

    // AWS CloudFront
    CLOUDFRONT_VIEWER_COUNTRY: 'cloudfront-viewer-country',
} as const;

// Get country code from request headers (supports multiple CDN providers)
export function getCountryFromHeaders(headers: Headers): string | null {
    // Check each possible header in order of preference
    const headerNames = Object.values(GEO_HEADERS);

    for (const headerName of headerNames) {
        const value = headers.get(headerName);
        if (value && value.length === 2) {
            return value.toUpperCase();
        }
    }

    return null;
}
