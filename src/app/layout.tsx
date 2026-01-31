/**
 * Root Layout
 * Layout chung cho toàn bộ app
 */

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { SessionProvider } from '@/components/providers/SessionProvider';
import { Toaster } from 'react-hot-toast';
import './globals.css';
import 'flag-icons/css/flag-icons.min.css';

const inter = Inter({ subsets: ['latin', 'vietnamese'] });

export const metadata: Metadata = {
    title: 'Appvip',
    description: 'Nền tảng Appvip với Chat, Image & Video Generation',
    keywords: ['AI', 'SaaS', 'Chat', 'Image Generation', 'Video Generation', 'Appvip'],
    icons: {
        icon: '/icon/Logo Appvip/ivacon.1.png',
        apple: '/icon/Logo Appvip/ivacon.1.png',
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html suppressHydrationWarning>
            <head>
                <meta name="theme-color" content="#ffffff" />
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                            (function() {
                                try {
                                    var theme = localStorage.getItem('theme') || 'system';
                                    var resolved = theme;
                                    if (theme === 'system') {
                                        resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                                    }
                                    document.documentElement.classList.add(resolved);
                                    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#1f2937' : '#ffffff');
                                } catch (e) {}
                            })();
                        `,
                    }}
                />
            </head>
            <body className={`${inter.className} bg-dark-50 text-dark-900 dark:bg-gray-900 dark:text-gray-100 transition-colors duration-200`}>
                <SessionProvider>
                    <ThemeProvider>
                        {children}
                    </ThemeProvider>
                </SessionProvider>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: '#fff',
                            color: '#0f172a',
                            border: '1px solid #e2e8f0',
                            borderRadius: '0.75rem',
                            fontSize: '0.875rem',
                        },
                        success: {
                            iconTheme: {
                                primary: '#22c55e',
                                secondary: '#fff',
                            },
                        },
                        error: {
                            iconTheme: {
                                primary: '#ef4444',
                                secondary: '#fff',
                            },
                        },
                    }}
                />
            </body>
        </html>
    );
}
