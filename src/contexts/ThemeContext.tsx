'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { settingsService } from '@/services/settings.service';
import { useSession } from 'next-auth/react';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
    theme: Theme;
    resolvedTheme: 'light' | 'dark';
    setTheme: (theme: Theme) => Promise<void>;
    isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const { data: session, status } = useSession();
    const [theme, setThemeState] = useState<Theme>('system');
    const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
    const [isLoading, setIsLoading] = useState(true);
    const [mounted, setMounted] = useState(false);
    const hasLoadedFromAPI = useRef(false);

    // Determine actual theme based on system preference
    const getResolvedTheme = useCallback((themeValue: Theme): 'light' | 'dark' => {
        if (themeValue === 'system') {
            if (typeof window !== 'undefined') {
                return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            }
            return 'light';
        }
        return themeValue;
    }, []);

    // Apply theme to document
    const applyTheme = useCallback((resolved: 'light' | 'dark') => {
        if (typeof document !== 'undefined') {
            const root = document.documentElement;
            root.classList.remove('light', 'dark');
            root.classList.add(resolved);

            // Update meta theme-color for mobile browsers
            const metaThemeColor = document.querySelector('meta[name="theme-color"]');
            if (metaThemeColor) {
                metaThemeColor.setAttribute('content', resolved === 'dark' ? '#1f2937' : '#ffffff');
            }
        }
    }, []);

    // Load theme from localStorage first, then from API (only if authenticated)
    useEffect(() => {
        setMounted(true);

        // Load from localStorage first for instant application
        const savedTheme = localStorage.getItem('theme') as Theme | null;
        if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
            setThemeState(savedTheme);
            const resolved = getResolvedTheme(savedTheme);
            setResolvedTheme(resolved);
            applyTheme(resolved);
        }
        setIsLoading(false);
    }, [getResolvedTheme, applyTheme]);

    // Fetch from API only when authenticated (separate effect)
    useEffect(() => {
        if (status !== 'authenticated' || !session || hasLoadedFromAPI.current) {
            return;
        }

        const loadThemeFromAPI = async () => {
            try {
                hasLoadedFromAPI.current = true;
                const settings = await settingsService.getSettings();
                const apiTheme = settings.uiSettings.theme as Theme;
                setThemeState(apiTheme);
                localStorage.setItem('theme', apiTheme);
                const resolved = getResolvedTheme(apiTheme);
                setResolvedTheme(resolved);
                applyTheme(resolved);
            } catch (error) {
                console.error('Failed to load theme from API:', error);
            }
        };

        loadThemeFromAPI();
    }, [status, session, getResolvedTheme, applyTheme]);

    // Listen for system theme changes
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const handleChange = () => {
            if (theme === 'system') {
                const resolved = getResolvedTheme('system');
                setResolvedTheme(resolved);
                applyTheme(resolved);
            }
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [theme, getResolvedTheme, applyTheme]);

    // Set theme function
    const setTheme = async (newTheme: Theme) => {
        setThemeState(newTheme);
        localStorage.setItem('theme', newTheme);

        const resolved = getResolvedTheme(newTheme);
        setResolvedTheme(resolved);
        applyTheme(resolved);

        // Save to API only if authenticated
        if (status === 'authenticated' && session) {
            try {
                await settingsService.updateUiSettings({ theme: newTheme });
            } catch (error) {
                console.error('Failed to save theme to API:', error);
            }
        }
    };

    // Prevent flash of unstyled content
    if (!mounted) {
        return null;
    }

    return (
        <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, isLoading }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
