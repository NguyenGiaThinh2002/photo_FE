/**
 * NextAuth Middleware - Production Ready
 * Bảo vệ các routes cần authentication
 * Features:
 * - Route protection
 * - Security headers
 * - Session refresh handling
 * - URL-based locale routing
 * - Subdomain routing (admin.appvip.ai)
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth } from '@/auth';
import {
    IS_PRODUCTION,
    SECURITY_HEADERS,
    PROTECTED_ROUTES,
    COOKIE_DOMAIN,
} from '@/config/auth.config';
import { getCountryFromHeaders, getLocaleFromCountry } from '@/config/geo-locale';

// Supported locales
const locales = ['vi', 'en'];
const defaultLocale = 'vi';

// Subdomain configuration
const ADMIN_SUBDOMAIN = 'admin';
const MAIN_DOMAIN = process.env.NEXT_PUBLIC_APP_URL || 'https://appvip.ai';

// Check if request is from admin subdomain
function isAdminSubdomain(request: NextRequest): boolean {
    const host = request.headers.get('host') || '';
    // Check for admin.appvip.ai or admin.localhost:3000 (for dev)
    return host.startsWith(`${ADMIN_SUBDOMAIN}.`) || host.startsWith('admin.');
}

// Check if request is from www subdomain and redirect to non-www
function shouldRedirectWww(request: NextRequest): string | null {
    const host = request.headers.get('host') || '';
    // Check for www.appvip.ai
    if (host.startsWith('www.')) {
        const nonWwwHost = host.replace('www.', '');
        const protocol = request.headers.get('x-forwarded-proto') || 'https';
        return `${protocol}://${nonWwwHost}${request.nextUrl.pathname}${request.nextUrl.search}`;
    }
    return null;
}

// Add security headers to response
function addSecurityHeaders(response: NextResponse): NextResponse {
    if (IS_PRODUCTION) {
        Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
            if (value) {
                response.headers.set(key, value);
            }
        });
    }
    return response;
}

// Clear all auth-related cookies from response
// This is used to clear session cookies when session expires or on logout
function clearAuthCookiesFromResponse(response: NextResponse): void {
    const cookieNames = [
        'next-auth.session-token',
        '__Secure-next-auth.session-token',
        'next-auth.callback-url',
        'next-auth.csrf-token',
        'at_secure',
        'rt_secure',
    ];

    const expiredDate = new Date(0);

    for (const cookieName of cookieNames) {
        // Clear without domain
        response.cookies.set(cookieName, '', {
            path: '/',
            expires: expiredDate,
            httpOnly: true,
            secure: IS_PRODUCTION,
            sameSite: 'lax',
        });

        // Also clear with domain if COOKIE_DOMAIN is set
        if (COOKIE_DOMAIN) {
            response.cookies.set(cookieName, '', {
                path: '/',
                expires: expiredDate,
                domain: COOKIE_DOMAIN,
                httpOnly: true,
                secure: IS_PRODUCTION,
                sameSite: 'lax',
            });
        }
    }
}

// Get locale from URL path
function getLocaleFromPath(pathname: string): string | null {
    const segments = pathname.split('/');
    const possibleLocale = segments[1];
    return locales.includes(possibleLocale) ? possibleLocale : null;
}

// Get preferred locale from cookie, IP geolocation, or Accept-Language header
function getPreferredLocale(request: NextRequest): string {
    // 1. First check cookie (user's explicit preference)
    const localeCookie = request.cookies.get('locale')?.value;
    if (localeCookie && locales.includes(localeCookie)) {
        return localeCookie;
    }

    // 2. Then check IP-based geolocation (from CDN headers)
    const countryCode = getCountryFromHeaders(request.headers);
    if (countryCode) {
        const geoLocale = getLocaleFromCountry(countryCode);
        if (locales.includes(geoLocale)) {
            // Debug log
            if (process.env.NODE_ENV === 'development') {
                console.log('[Middleware] Geo-detected country:', countryCode, '→ locale:', geoLocale);
            }
            return geoLocale;
        }
    }

    // 3. Then check Accept-Language header
    const acceptLanguage = request.headers.get('Accept-Language');
    if (acceptLanguage) {
        const preferred = acceptLanguage
            .split(',')
            .map(lang => lang.split(';')[0].trim().split('-')[0])
            .find(lang => locales.includes(lang));
        if (preferred) {
            return preferred;
        }
    }

    return defaultLocale;
}

// Remove locale from pathname
function getPathnameWithoutLocale(pathname: string): string {
    const segments = pathname.split('/');
    if (locales.includes(segments[1])) {
        segments.splice(1, 1);
        return segments.join('/') || '/';
    }
    return pathname;
}

// Middleware function with auth
export default auth((request) => {
    const { pathname } = request.nextUrl;
    const session = request.auth;
    const isLoggedIn = !!session?.user;

    // Skip static files and API routes
    if (
        pathname.startsWith('/_next') ||
        pathname.startsWith('/api') ||
        pathname.includes('.') ||
        pathname.startsWith('/icon')
    ) {
        return NextResponse.next();
    }

    // Redirect www to non-www (only in production)
    if (IS_PRODUCTION) {
        const wwwRedirectUrl = shouldRedirectWww(request);
        if (wwwRedirectUrl) {
            return NextResponse.redirect(wwwRedirectUrl, { status: 301 });
        }
    }

    // Handle admin subdomain (admin.appvip.ai) - only in production
    if (IS_PRODUCTION && isAdminSubdomain(request)) {
        // Get locale from URL or use default
        let pathnameLocale = getLocaleFromPath(pathname);
        let pathWithoutLocale = pathnameLocale
            ? getPathnameWithoutLocale(pathname)
            : pathname;

        // If path doesn't start with /admin, rewrite to /admin path
        if (!pathWithoutLocale.startsWith('/admin')) {
            const locale = pathnameLocale || defaultLocale;
            const adminPath = pathWithoutLocale === '/'
                ? `/${locale}/admin`
                : `/${locale}/admin${pathWithoutLocale}`;

            // Rewrite URL (keep admin.appvip.ai in browser, serve /vi/admin content)
            const url = request.nextUrl.clone();
            url.pathname = adminPath;

            // Continue with auth check after rewrite
            const rewrittenRequest = NextResponse.rewrite(url);

            // Check if user is admin before allowing access - redirect to homepage
            if (!isLoggedIn) {
                const homeUrl = new URL(`/${locale}`, request.url);
                return addSecurityHeaders(NextResponse.redirect(homeUrl));
            }
            if (session.user?.role !== 'admin' && !session.user?.isAdmin) {
                // Redirect non-admin users to main domain dashboard
                return addSecurityHeaders(
                    NextResponse.redirect(new URL(`${MAIN_DOMAIN}/${locale}/dashboard`, request.url))
                );
            }

            return addSecurityHeaders(rewrittenRequest);
        }
    }

    // Get locale from URL
    const pathnameLocale = getLocaleFromPath(pathname);
    const preferredLocale = getPreferredLocale(request);

    // If no locale in URL, redirect to add locale prefix
    if (!pathnameLocale) {
        const newUrl = new URL(`/${preferredLocale}${pathname === '/' ? '' : pathname}`, request.url);
        newUrl.search = request.nextUrl.search;
        const response = NextResponse.redirect(newUrl);
        // Set cookie for future visits
        response.cookies.set('locale', preferredLocale, {
            path: '/',
            maxAge: 60 * 60 * 24 * 365, // 1 year
            sameSite: 'lax',
        });
        return addSecurityHeaders(response);
    }

    // Get path without locale for route matching
    const pathWithoutLocale = getPathnameWithoutLocale(pathname);

    // Debug log for development
    if (process.env.NODE_ENV === 'development') {
        console.log('[Middleware] Path:', pathname, 'Locale:', pathnameLocale, 'LoggedIn:', isLoggedIn);
    }

    // If already on login page with error=SessionExpired, don't redirect again
    // This prevents infinite redirect loop
    const hasSessionExpiredError = request.nextUrl.searchParams.get('error') === 'SessionExpired';
    if (pathWithoutLocale === '/login' && hasSessionExpiredError) {
        // Clear auth cookies to prevent redirect loop and allow login page to load
        const response = NextResponse.next();
        clearAuthCookiesFromResponse(response);
        return addSecurityHeaders(response);
    }

    // Check if on protected route (using path without locale)
    const isOnDashboard = PROTECTED_ROUTES.authenticated.some(
        route => pathWithoutLocale.startsWith(route)
    );
    const isOnAdmin = PROTECTED_ROUTES.admin.some(
        route => pathWithoutLocale.startsWith(route)
    );
    const isOnAuthPages = PROTECTED_ROUTES.authPages.includes(pathWithoutLocale);
    const isOnProtectedRoute = isOnDashboard || isOnAdmin;

    // Handle session error (token refresh failed) - redirect to homepage instead of login
    // For public routes (like home page), just clear the session and continue
    if (session?.error === 'RefreshAccessTokenError') {
        if (isOnProtectedRoute) {
            // On protected routes: redirect to homepage (not login)
            const homeUrl = new URL(`/${pathnameLocale}`, request.url);
            const response = NextResponse.redirect(homeUrl);
            clearAuthCookiesFromResponse(response);
            return addSecurityHeaders(response);
        } else {
            // On public routes: just clear cookies and continue (user can still view public pages)
            const response = NextResponse.next();
            clearAuthCookiesFromResponse(response);
            return addSecurityHeaders(response);
        }
    }

    // Redirect authenticated users away from auth pages
    // BUT skip redirect if there's a SessionExpired error (user needs to see login page)
    if (isOnAuthPages && isLoggedIn && !hasSessionExpiredError) {
        const redirectPath = session.user?.isAdmin || session.user?.role === 'admin'
            ? `/${pathnameLocale}/admin`
            : `/${pathnameLocale}`;
        return addSecurityHeaders(NextResponse.redirect(new URL(redirectPath, request.url)));
    }

    // Protect dashboard routes - redirect to homepage instead of login
    if (isOnDashboard && !isLoggedIn) {
        const homeUrl = new URL(`/${pathnameLocale}`, request.url);
        return addSecurityHeaders(NextResponse.redirect(homeUrl));
    }

    // Protect admin routes - redirect to homepage instead of login
    if (isOnAdmin) {
        if (!isLoggedIn) {
            const homeUrl = new URL(`/${pathnameLocale}`, request.url);
            return addSecurityHeaders(NextResponse.redirect(homeUrl));
        }
        if (session.user?.role !== 'admin' && !session.user?.isAdmin) {
            return addSecurityHeaders(
                NextResponse.redirect(new URL(`/${pathnameLocale}`, request.url))
            );
        }
    }

    // Update locale cookie to match URL locale (URL is source of truth)
    // This ensures that when user changes language, the cookie is synced with the URL
    const response = NextResponse.next();
    const currentLocaleCookie = request.cookies.get('locale')?.value;
    if (currentLocaleCookie !== pathnameLocale) {
        response.cookies.set('locale', pathnameLocale, {
            path: '/',
            maxAge: 60 * 60 * 24 * 365, // 1 year
            sameSite: 'lax',
        });
    }

    return addSecurityHeaders(response);
});

export const config = {
    matcher: [
        // Match all paths except static files
        '/((?!_next/static|_next/image|favicon.ico|icon/).*)',
    ],
};
