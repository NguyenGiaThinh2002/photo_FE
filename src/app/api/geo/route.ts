/**
 * Geo Location API
 * Returns the detected country and suggested locale based on IP
 */

import { NextResponse } from 'next/server';
import { getCountryFromHeaders, getLocaleFromCountry, GEO_HEADERS } from '@/config/geo-locale';

export async function GET(request: Request) {
    const headers = new Headers(request.headers);

    // Get country from headers (CDN-provided)
    const countryCode = getCountryFromHeaders(headers);
    const detectedLocale = getLocaleFromCountry(countryCode);

    // Get client IP for logging (if available)
    const clientIP = headers.get('x-forwarded-for')?.split(',')[0] ||
        headers.get('x-real-ip') ||
        'unknown';

    // Debug: show which header was used
    let detectionMethod = 'default';
    for (const [name, headerKey] of Object.entries(GEO_HEADERS)) {
        if (headers.get(headerKey)) {
            detectionMethod = name;
            break;
        }
    }

    return NextResponse.json({
        success: true,
        data: {
            countryCode: countryCode || null,
            detectedLocale,
            detectionMethod,
            clientIP: process.env.NODE_ENV === 'development' ? clientIP : undefined,
        }
    });
}
