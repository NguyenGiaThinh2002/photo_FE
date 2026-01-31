/**
 * Auth Configuration for Production
 * Cấu hình authentication với domain-aware cookies
 */

// Environment detection
export const IS_PRODUCTION = process.env.NODE_ENV === 'production';
export const IS_DEVELOPMENT = process.env.NODE_ENV === 'development';

// API URL
export const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Domain configuration
// In production, extract domain from NEXTAUTH_URL or use configured domain
const getBaseDomain = (): string | undefined => {
    const configuredDomain = process.env.COOKIE_DOMAIN;

    // If explicitly configured, use it
    if (configuredDomain) {
        return configuredDomain;
    }

    return undefined;
};

export const COOKIE_DOMAIN = getBaseDomain();

// Session configuration
export const SESSION_CONFIG = {
    // JWT strategy is better for serverless deployments
    strategy: 'jwt' as const,

    // Session max age (7 days for remember me, shorter for security-sensitive apps)
    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds

    // Update session every 24 hours if user is active
    updateAge: 24 * 60 * 60, // 24 hours in seconds
};

// Token configuration
export const TOKEN_CONFIG = {
    // Access token expiry (should match backend)
    accessTokenExpiry: 15 * 60 * 1000, // 15 minutes

    // Refresh token expiry
    refreshTokenExpiry: 7 * 24 * 60 * 60 * 1000, // 7 days

    // Refresh buffer - refresh token when this much time is left
    refreshBuffer: 5 * 60 * 1000, // 5 minutes before expiry

    // Minimum time between refresh attempts
    refreshInterval: 30 * 1000, // 30 seconds

    // Max retry attempts for refresh
    maxRefreshRetries: 3,
};

// Cookie configuration
export const COOKIE_CONFIG = {
    // HttpOnly prevents JavaScript access (XSS protection)
    httpOnly: true,

    // Secure in production (HTTPS only)
    secure: IS_PRODUCTION,

    // SameSite for CSRF protection
    // - 'strict': Cookie only sent for same-site requests
    // - 'lax': Cookie sent for top-level navigations and GET from external sites
    // - 'none': Cookie sent with all requests (requires secure: true)
    sameSite: IS_PRODUCTION ? 'lax' as const : 'lax' as const,

    // Cookie path
    path: '/',

    // Domain for cookie (undefined = current domain only)
    domain: COOKIE_DOMAIN,
};

// Security headers for production
export const SECURITY_HEADERS = {
    // Prevent clickjacking
    'X-Frame-Options': 'DENY',

    // Prevent MIME type sniffing
    'X-Content-Type-Options': 'nosniff',

    // XSS protection
    'X-XSS-Protection': '1; mode=block',

    // Referrer policy
    'Referrer-Policy': 'strict-origin-when-cross-origin',

    // Content Security Policy (customize based on your needs)
    'Content-Security-Policy': IS_PRODUCTION
        ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self' https://accounts.google.com " + (API_URL || '')
        : undefined,
};

// Protected routes configuration
export const PROTECTED_ROUTES = {
    // Routes that require authentication
    authenticated: [
        '/dashboard',
        '/payment',
        '/settings',
    ],

    // Routes that require admin role
    admin: [
        '/admin',
    ],

    // Auth pages (redirect if already logged in)
    authPages: [
        '/login',
        '/register',
    ],

    // Public routes (no authentication required)
    public: [
        '/',
        '/about',
        '/pricing',
        '/api/auth',
    ],
};

// Rate limiting configuration
export const RATE_LIMIT_CONFIG = {
    // Window duration in milliseconds
    windowMs: 60 * 1000, // 1 minute

    // Max requests per window for auth endpoints
    authMax: 5,

    // Max requests per window for API endpoints
    apiMax: 100,
};

export default {
    IS_PRODUCTION,
    IS_DEVELOPMENT,
    API_URL,
    COOKIE_DOMAIN,
    SESSION_CONFIG,
    TOKEN_CONFIG,
    COOKIE_CONFIG,
    SECURITY_HEADERS,
    PROTECTED_ROUTES,
    RATE_LIMIT_CONFIG,
};
