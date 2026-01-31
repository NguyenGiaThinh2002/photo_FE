/**
 * NextAuth Configuration - Production Ready
 * Cấu hình xác thực với NextAuth.js v5
 * Features:
 * - Domain-aware cookies
 * - Automatic token refresh
 * - Security best practices
 */

import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import type { DefaultSession, NextAuthConfig } from 'next-auth';
import {
    SESSION_CONFIG,
    TOKEN_CONFIG,
} from '@/config/auth.config';

// API URLs for different contexts:
// - INTERNAL_API_URL: For server-side calls (Docker internal or VPS IP with HTTP)
// - NEXT_PUBLIC_API_URL: For client-side calls (public HTTPS domain)
// 
// In production with Coolify:
//   Use INTERNAL_API_URL=https://api.appvip.ai (public URL via Traefik)
//   Docker internal networking may not work in Coolify's deployment model
//
// In production Docker Compose (same network):
//   INTERNAL_API_URL=http://backend:3000 (Docker service name)
//
// Server-side fetch uses INTERNAL_API_URL
// Client-side fetch uses NEXT_PUBLIC_API_URL (HTTPS, public domain)

const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.appvip.ai';

// Get internal API URL with validation
const getInternalApiUrl = () => {
    const internalUrl = process.env.INTERNAL_API_URL;
    // Check for valid URL (not empty, not containing duplicate assignment)
    if (internalUrl &&
        internalUrl.trim() !== '' &&
        !internalUrl.includes('INTERNAL_API_URL=') &&
        (internalUrl.startsWith('http://') || internalUrl.startsWith('https://'))) {
        return internalUrl;
    }
    // Fallback to public URL
    return PUBLIC_API_URL;
};

const INTERNAL_API_URL = getInternalApiUrl();
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Helper function to fetch with fallback to public URL
// Uses shorter timeout for internal URLs (fail fast if Docker network not available)
// Uses longer timeout for public URLs
async function fetchWithFallback(
    path: string,
    options: RequestInit = {}
): Promise<Response> {
    // Build URL list with timeout configs
    // Internal URLs get short timeout (5s) - fail fast if not available
    // Public URLs get longer timeout (30s) - may have network latency
    const urlConfigs: Array<{ url: string; timeout: number; isInternal: boolean }> = [];

    if (INTERNAL_API_URL) {
        // Check if URL is internal (Docker network, localhost, or Coolify container names)
        // Coolify container names follow pattern: {service-id}-{timestamp} (e.g., pc4c4o48s8cgg8ck0040s80k-120409234452)
        const isCoolifyContainerName = /^https?:\/\/[a-z0-9]{26}-\d{12}:\d+/.test(INTERNAL_API_URL);
        const isInternalNetwork = INTERNAL_API_URL.includes('localhost') ||
            INTERNAL_API_URL.includes('127.0.0.1') ||
            INTERNAL_API_URL.includes('backend') ||
            INTERNAL_API_URL.includes('appvip-backend') ||
            INTERNAL_API_URL.startsWith('http://10.') || // Docker internal IPs
            INTERNAL_API_URL.startsWith('http://172.') || // Docker bridge IPs
            isCoolifyContainerName ||
            !INTERNAL_API_URL.includes('.');
        urlConfigs.push({
            url: INTERNAL_API_URL,
            timeout: isInternalNetwork ? 3000 : 30000, // 3s for internal (reduced from 5s), 30s for external
            isInternal: isInternalNetwork
        });
    }

    if (PUBLIC_API_URL && PUBLIC_API_URL !== INTERNAL_API_URL) {
        urlConfigs.push({
            url: PUBLIC_API_URL,
            timeout: 30000, // 30s for public URL
            isInternal: false
        });
    }

    let lastError: Error | null = null;

    for (const config of urlConfigs) {
        try {
            const fullUrl = `${config.url}${path}`;
            console.log(`[fetchWithFallback] Trying: ${fullUrl} (timeout: ${config.timeout}ms, internal: ${config.isInternal})`);

            const controller = new AbortController();
            const timeoutId = setTimeout(() => {
                console.log(`[fetchWithFallback] Timeout reached for: ${fullUrl}`);
                controller.abort();
            }, config.timeout);

            const response = await fetch(fullUrl, {
                ...options,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);
            console.log(`[fetchWithFallback] Success: ${fullUrl} - Status: ${response.status}`);
            return response;
        } catch (error: any) {
            lastError = error;
            const errorType = error.name === 'AbortError' ? 'TIMEOUT' :
                error.cause?.code === 'ENOTFOUND' ? 'DNS_ERROR' : error.name;
            console.error(`[fetchWithFallback] Failed (${errorType}): ${config.url}${path} - ${error.message}`);
            // Continue to next URL
        }
    }

    throw lastError || new Error('All API endpoints failed');
}

console.log('[NextAuth] INTERNAL_API_URL:', INTERNAL_API_URL);
console.log('[NextAuth] PUBLIC_API_URL:', PUBLIC_API_URL);
console.log('[NextAuth] NODE_ENV:', process.env.NODE_ENV);
console.log('[NextAuth] IS_PRODUCTION:', IS_PRODUCTION);

// Extend session type
declare module 'next-auth' {
    interface Session {
        user: {
            id: string;
            email: string;
            name?: string | null;
            image?: string | null;
            role: 'user' | 'admin';
            plan: 'free' | 'basic' | 'pro' | 'premium' | 'enterprise';
            isAdmin: boolean;
        } & DefaultSession['user'];
        accessToken: string;
        accessTokenExpires: number;
        error?: string;
    }

    interface User {
        id?: string;
        role?: 'user' | 'admin';
        plan?: 'free' | 'basic' | 'pro' | 'premium' | 'enterprise';
        isAdmin?: boolean;
        accessToken?: string;
    }
}

// Helper to refresh access token from backend
async function refreshAccessToken(token: any) {
    try {
        const response = await fetchWithFallback('/api/auth/refresh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
        });

        if (!response.ok) {
            throw new Error('Failed to refresh token');
        }

        const data = await response.json();

        if (data.success && data.data?.accessToken) {
            return {
                ...token,
                accessToken: data.data.accessToken,
                accessTokenExpires: Date.now() + TOKEN_CONFIG.accessTokenExpiry,
                refreshError: undefined,
            };
        }

        throw new Error('Invalid refresh response');
    } catch (error) {
        return {
            ...token,
            refreshError: 'RefreshAccessTokenError',
        };
    }
}

// NextAuth configuration
const authConfig: NextAuthConfig = {
    pages: {
        signIn: '/login',
        signOut: '/login',
        error: '/login',
    },

    session: {
        strategy: SESSION_CONFIG.strategy,
        maxAge: SESSION_CONFIG.maxAge,
        updateAge: SESSION_CONFIG.updateAge,
    },

    // Let NextAuth handle cookies automatically
    // Custom cookie config removed - was causing issues in production

    secret: process.env.NEXTAUTH_SECRET,
    debug: !IS_PRODUCTION,

    // Trust proxy for proper cookie handling behind reverse proxy
    trustHost: true,

    // Use secure cookies in production
    useSecureCookies: IS_PRODUCTION,

    callbacks: {
        // Authorization callback - runs on every request
        // We return true here and let the middleware handle redirects
        // This avoids issues with Vercel Edge Runtime
        authorized({ auth, request: { nextUrl } }) {
            // Always return true - let middleware handle protection logic
            // This prevents issues with Edge Runtime on Vercel
            return true;
        },

        // JWT callback - handle token refresh
        async jwt({ token, user, trigger, session }) {
            console.log('[JWT] ========== JWT CALLBACK ==========');
            console.log('[JWT] trigger:', trigger);
            console.log('[JWT] has user:', !!user);
            console.log('[JWT] user data:', user ? JSON.stringify(user) : 'null');

            // Initial sign in - add user data to token
            if (user) {
                const newToken = {
                    ...token,
                    id: user.id,
                    role: user.role,
                    plan: user.plan,
                    isAdmin: user.isAdmin,
                    accessToken: user.accessToken,
                    accessTokenExpires: Date.now() + TOKEN_CONFIG.accessTokenExpiry,
                    lastRefresh: Date.now(),
                };
                console.log('[JWT] Created new token with user data');
                console.log('[JWT] ========== JWT END ==========');
                return newToken;
            }

            // Handle session update (called when update() is invoked)
            if (trigger === 'update' && session?.user) {
                token.role = session.user.role || token.role;
                token.plan = session.user.plan || token.plan;
                token.isAdmin = session.user.isAdmin ?? token.isAdmin;
            }

            console.log('[JWT] Returning existing token');
            console.log('[JWT] ========== JWT END ==========');

            // Refresh user data from backend periodically
            const now = Date.now();
            const lastRefresh = (token.lastRefresh as number) || 0;

            if (token.accessToken && now - lastRefresh > TOKEN_CONFIG.refreshInterval) {
                try {
                    const response = await fetchWithFallback('/api/user/me', {
                        headers: {
                            Authorization: `Bearer ${token.accessToken}`,
                        },
                        cache: 'no-store',
                    });

                    if (response.ok) {
                        const data = await response.json();
                        const userData = data.data?.user;
                        if (userData) {
                            token.role = userData.role;
                            token.plan = userData.plan;
                            token.isAdmin = userData.isAdmin || userData.role === 'admin';
                            token.lastRefresh = now;
                        }
                    } else if (response.status === 401) {
                        // Token expired, try to refresh
                        const refreshedToken = await refreshAccessToken(token);
                        return refreshedToken;
                    }
                } catch (error) {
                    // Silently fail - keep existing token data
                }
            }

            return token;
        },

        // Session callback - expose token data to client
        async session({ session, token }) {
            if (token && session.user) {
                session.user.id = token.id as string;
                session.user.role = token.role as any;
                session.user.plan = token.plan as any;
                session.user.isAdmin = token.isAdmin as boolean;
                session.accessToken = token.accessToken as string;
                session.accessTokenExpires = token.accessTokenExpires as number;

                // Pass refresh error to client
                if (token.refreshError) {
                    session.error = token.refreshError as string;
                }
            }
            return session;
        },
    },

    providers: [
        // Google OAuth Provider
        Google({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            authorization: {
                params: {
                    prompt: 'consent',
                    access_type: 'offline',
                    response_type: 'code',
                },
            },
            async profile(profile, tokens) {
                try {
                    console.log('[Google OAuth] Authenticating with backend...');
                    const response = await fetchWithFallback('/api/auth/google', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ idToken: tokens.id_token }),
                    });

                    if (!response.ok) {
                        console.error('[Google OAuth] Backend response not ok:', response.status);
                        throw new Error('Failed to authenticate with backend');
                    }

                    const data = await response.json();
                    const user = data.data.user;
                    console.log('[Google OAuth] Success, user:', user.email);

                    return {
                        id: user._id,
                        email: user.email,
                        name: user.fullName || user.email.split('@')[0],
                        image: user.profile?.avatar || profile.picture,
                        role: user.role,
                        plan: user.plan,
                        isAdmin: user.isAdmin || user.role === 'admin',
                        accessToken: data.data.accessToken,
                    };
                } catch (error) {
                    console.error('[Google OAuth] Error:', error);
                    throw new Error('Authentication failed');
                }
            },
        }),

        // Credentials Provider (Email/Password)
        Credentials({
            name: 'credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials) {
                console.log('[Credentials] ========== AUTHORIZE START ==========');
                console.log('[Credentials] INTERNAL_API_URL:', INTERNAL_API_URL);
                console.log('[Credentials] PUBLIC_API_URL:', PUBLIC_API_URL);
                console.log('[Credentials] credentials received:', !!credentials);

                if (!credentials?.email || !credentials?.password) {
                    console.log('[Credentials] ERROR: Missing email or password');
                    return null;
                }

                console.log('[Credentials] Email:', credentials.email);

                try {
                    console.log('[Credentials] Calling fetchWithFallback for /api/auth/login');

                    const response = await fetchWithFallback('/api/auth/login', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json',
                        },
                        body: JSON.stringify({
                            email: credentials.email,
                            password: credentials.password,
                        }),
                    });

                    console.log('[Credentials] Response status:', response.status);
                    const data = await response.json();
                    console.log('[Credentials] Response success:', data.success);
                    console.log('[Credentials] Has user:', !!data.data?.user);
                    console.log('[Credentials] Has token:', !!data.data?.accessToken);

                    if (!response.ok || !data.success) {
                        console.log('[Credentials] LOGIN FAILED:', data.message || data.error);
                        console.log('[Credentials] ========== AUTHORIZE END (FAILED) ==========');
                        return null;
                    }

                    const user = data.data.user;
                    console.log('[Credentials] User ID:', user._id);
                    console.log('[Credentials] User email:', user.email);
                    console.log('[Credentials] User role:', user.role);

                    const returnUser = {
                        id: user._id,
                        email: user.email,
                        name: user.fullName || user.email.split('@')[0],
                        image: user.profile?.avatar,
                        role: user.role,
                        plan: user.plan,
                        isAdmin: user.isAdmin || user.role === 'admin',
                        accessToken: data.data.accessToken,
                    };

                    console.log('[Credentials] RETURNING USER:', JSON.stringify(returnUser));
                    console.log('[Credentials] ========== AUTHORIZE END ==========');

                    return returnUser;
                } catch (error: any) {
                    console.error('[Credentials] EXCEPTION:', error.message);
                    console.error('[Credentials] Error name:', error.name);
                    console.error('[Credentials] Error cause:', error.cause?.message);
                    console.error('[Credentials] STACK:', error.stack);
                    console.log('[Credentials] ========== AUTHORIZE END (FAILED) ==========');
                    return null;
                }
            },
        }),
    ],
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
