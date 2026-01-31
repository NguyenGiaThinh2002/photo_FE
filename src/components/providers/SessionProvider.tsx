/**
 * SessionProvider Component
 * Wrapper để cung cấp session context cho client components
 */

'use client';

import { SessionProvider as NextAuthSessionProvider } from 'next-auth/react';
import { ReactNode } from 'react';

interface SessionProviderProps {
    children: ReactNode;
}

export function SessionProvider({ children }: SessionProviderProps) {
    return (
        <NextAuthSessionProvider
            basePath="/api/auth"
            refetchInterval={5 * 60} // Refetch every 5 minutes
            refetchOnWindowFocus={true} // Refetch when window focus
        >
            {children}
        </NextAuthSessionProvider>
    );
}

export default SessionProvider;
