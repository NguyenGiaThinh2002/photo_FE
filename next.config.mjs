import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// API URL - must be set in Vercel environment variables
const API_URL = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL;

/** @type {import('next').NextConfig} */
const nextConfig = {
    // Enable standalone output for Docker
    output: 'standalone',

    // Rewrites để proxy API calls tới backend
    async rewrites() {
        // Skip rewrites if API_URL is not configured
        if (!API_URL) {
            console.warn('Warning: NEXT_PUBLIC_API_URL is not set. API rewrites disabled.');
            return [];
        }
        return [
            {
                // Proxy tất cả /api/* TRỪ /api/auth/* (NextAuth routes)
                source: '/api/:path((?!auth).*)',
                destination: `${API_URL}/api/:path*`,
            },
        ];
    },

    // Redirects for admin subdomain
    async redirects() {
        return [
            // Redirect admin.appvip.ai/vi/admin/* to admin.appvip.ai/* (cleaner URLs)
            // This is optional - remove if you want to keep /vi/admin in URL
        ];
    },

    // Images từ external sources
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '**',
            },
        ],
    },
    // Logging for debugging
    logging: {
        fetches: {
            fullUrl: true,
        },
    },
};

export default withNextIntl(nextConfig);
