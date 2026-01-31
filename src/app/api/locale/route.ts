/**
 * Locale Change API Route
 * Handles locale switching via server-side redirect
 */

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const locale = searchParams.get('locale');
    const redirect = searchParams.get('redirect') || '/';
    
    // Validate locale
    const validLocales = ['vi', 'en'];
    if (!locale || !validLocales.includes(locale)) {
        return NextResponse.redirect(new URL('/vi', request.url));
    }
    
    // Build new URL with locale
    const newPath = redirect.startsWith('/') ? redirect : `/${redirect}`;
    const newUrl = new URL(`/${locale}${newPath}`, request.url);
    
    // Preserve query parameters (except locale and redirect)
    request.nextUrl.searchParams.forEach((value, key) => {
        if (key !== 'locale' && key !== 'redirect') {
            newUrl.searchParams.set(key, value);
        }
    });
    
    // Create response with redirect
    const response = NextResponse.redirect(newUrl);
    
    // Set locale cookie
    response.cookies.set('locale', locale, {
        path: '/',
        maxAge: 60 * 60 * 24 * 365, // 1 year
        sameSite: 'lax',
    });
    
    return response;
}


