/**
 * Navbar Component
 * Top navigation bar - Optimized version
 */

'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Logo } from './Logo';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from 'next-auth/react';
import { clearAllCookies } from '@/utils/cookies';
import { clearSessionCache } from '@/services/api';
import {
    LogOut,
    User,
    Settings,
    CreditCard,
    Menu,
    ImageIcon,
    MessageSquare,
    Shield,
    ChevronDown,
} from 'lucide-react';
import { useState, useRef, useEffect, useMemo, useCallback, memo } from 'react';
import { cn } from '@/utils/helpers';
import LanguageSwitcher from './LanguageSwitcher';
import { Link } from './LocaleLink';
import { useUsage } from '@/contexts';
import { billingService } from '@/services';

interface NavbarProps {
    onMenuClick?: () => void;
}

// Memoized Badge Component for better performance
const UsageBadge = memo(
    ({
        href,
        icon: Icon,
        value,
        total,
        isUnlimited,
        usingPersonalKey,
        label,
        ariaLabel,
    }: {
        href: string;
        icon: typeof MessageSquare;
        value: number;
        total: number;
        isUnlimited?: boolean;
        usingPersonalKey?: boolean;
        label: string;
        ariaLabel: string;
    }) => {
        const remaining = Math.max(0, total - value);
        const colorClass = usingPersonalKey
            ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
            : isUnlimited
                ? 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                : remaining <= 0
                    ? 'bg-red-100 text-red-700 hover:bg-red-200'
                    : remaining <= 5
                        ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                        : total >= 50 && remaining <= 10
                            ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                            : 'bg-green-100 text-green-700 hover:bg-green-200';

        return (
            <Link
                href={href}
                className={cn(
                    'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all hover:scale-105',
                    colorClass
                )}
                title={label}
                aria-label={ariaLabel}
            >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">
                    {usingPersonalKey ? label : isUnlimited ? '∞' : `${remaining}/${total}`}
                </span>
            </Link>
        );
    }
);
UsageBadge.displayName = 'UsageBadge';

// Memoized Plan Badge Component
const PlanBadge = memo(({ plan }: { plan: string }) => {
    const colorClass = useMemo(() => {
        switch (plan) {
            case 'enterprise':
                return 'bg-purple-100 text-purple-700';
            case 'premium':
                return 'bg-amber-100 text-amber-700';
            case 'pro':
                return 'bg-brand-100 text-brand-600';
            case 'basic':
                return 'bg-blue-100 text-blue-700';
            default:
                return 'bg-dark-100 text-dark-600';
        }
    }, [plan]);

    return (
        <div
            className={cn(
                'hidden rounded-full px-3 py-1 text-xs font-medium sm:block',
                colorClass
            )}
            aria-label={`Current plan: ${plan}`}
        >
            {plan.charAt(0).toUpperCase() + plan.slice(1)}
        </div>
    );
});
PlanBadge.displayName = 'PlanBadge';

export function Navbar({ onMenuClick }: NavbarProps) {
    const t = useTranslations();
    const locale = useLocale();
    const { user, isAuthenticated } = useAuth();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const [currentPlan, setCurrentPlan] = useState<string | null>(null);

    // Fetch current plan from subscription with proper error handling
    useEffect(() => {
        const fetchPlan = async () => {
            if (!isAuthenticated) return;
            try {
                const res = await billingService.getSubscription();
                const sub = res.subscription || res.data?.subscription;
                setCurrentPlan(sub?.plan || user?.plan || 'free');
            } catch (error) {
                setCurrentPlan(user?.plan || 'free');
            }
        };
        fetchPlan();
    }, [isAuthenticated, user?.plan]);

    // Get usage context safely
    const usageContext = useMemo(() => {
        try {
            return useUsage();
        } catch {
            return {
                imageUsage: null,
                chatUsage: null,
                loading: false,
                usingPersonalKey: false,
            };
        }
    }, []);

    const { imageUsage, chatUsage, loading: usageLoading, usingPersonalKey } = usageContext;

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };

        if (isDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [isDropdownOpen]);

    // Close dropdown on Escape key
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && isDropdownOpen) {
                setIsDropdownOpen(false);
            }
        };

        if (isDropdownOpen) {
            document.addEventListener('keydown', handleEscape);
            return () => document.removeEventListener('keydown', handleEscape);
        }
    }, [isDropdownOpen]);

    const handleLogout = useCallback(async () => {
        setIsDropdownOpen(false);
        clearAllCookies();
        clearSessionCache();
        await signOut({ callbackUrl: '/login' });
    }, []);

    const toggleDropdown = useCallback(() => {
        setIsDropdownOpen((prev) => !prev);
    }, []);

    const userInitial = useMemo(
        () => user?.firstName?.[0] || user?.email[0].toUpperCase() || '?',
        [user]
    );

    const userDisplayName = useMemo(
        () => user?.firstName || user?.email.split('@')[0] || 'User',
        [user]
    );

    return (
        <nav
            className="sticky top-0 z-40 border-b border-dark-200 bg-white/80 backdrop-blur-md"
            role="navigation"
            aria-label="Main navigation"
        >
            <div className="flex h-16 items-center justify-between px-4 lg:px-6">
                {/* Left side */}
                <div className="flex items-center gap-4">
                    {/* Mobile menu button */}
                    <button
                        onClick={onMenuClick}
                        className="rounded-lg p-2 text-dark-500 transition-colors hover:bg-dark-100 focus:outline-none focus:ring-2 focus:ring-brand-500 lg:hidden"
                        aria-label={t('nav.toggleMenu')}
                        aria-expanded={false}
                    >
                        <Menu className="h-5 w-5" aria-hidden="true" />
                    </button>

                    {/* Logo - Link to home page */}
                    <Link
                        href="/"
                        className="flex items-center transition-opacity hover:opacity-80"
                        aria-label="Home"
                    >
                        <Logo height={40} />
                    </Link>
                </div>

                {/* Right side */}
                <div className="flex items-center gap-2 sm:gap-3">
                    {/* Language Switcher */}
                    <LanguageSwitcher />

                    {isAuthenticated && user ? (
                        <>
                            {/* Chat Credits Badge */}
                            {chatUsage && !usageLoading && (
                                <UsageBadge
                                    href="/dashboard/ai/chat"
                                    icon={MessageSquare}
                                    value={chatUsage.used || 0}
                                    total={chatUsage.limit || 50}
                                    isUnlimited={chatUsage.isUnlimited}
                                    usingPersonalKey={usingPersonalKey}
                                    label={
                                        usingPersonalKey
                                            ? t('dashboard.personalKey')
                                            : t('dashboard.chatUsageRemaining')
                                    }
                                    ariaLabel={`Chat usage: ${chatUsage.remaining} of ${chatUsage.limit} remaining`}
                                />
                            )}

                            {/* Image Credits Badge */}
                            {imageUsage && !usageLoading && (
                                <UsageBadge
                                    href="/dashboard/billing"
                                    icon={ImageIcon}
                                    value={imageUsage.used || 0}
                                    total={imageUsage.limit || 5}
                                    usingPersonalKey={usingPersonalKey}
                                    label={
                                        usingPersonalKey
                                            ? t('dashboard.personalKey')
                                            : t('dashboard.imageUsageRemaining')
                                    }
                                    ariaLabel={`Image usage: ${imageUsage.remaining} of ${imageUsage.limit} remaining`}
                                />
                            )}

                            {/* Plan badge */}
                            {currentPlan && <PlanBadge plan={currentPlan} />}

                            {/* User dropdown */}
                            <div className="relative" ref={dropdownRef}>
                                <button
                                    onClick={toggleDropdown}
                                    className="flex items-center gap-2 rounded-lg p-2 transition-colors hover:bg-dark-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                    aria-label="User menu"
                                    aria-expanded={isDropdownOpen}
                                    aria-haspopup="true"
                                >
                                    <div
                                        className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-600"
                                        aria-hidden="true"
                                    >
                                        {userInitial}
                                    </div>
                                    <span className="hidden text-sm font-medium text-dark-700 md:block">
                                        {userDisplayName}
                                    </span>
                                    <ChevronDown
                                        className={cn(
                                            'hidden h-4 w-4 text-dark-500 transition-transform md:block',
                                            isDropdownOpen && 'rotate-180'
                                        )}
                                        aria-hidden="true"
                                    />
                                </button>

                                {/* Dropdown menu */}
                                {isDropdownOpen && (
                                    <div
                                        className="absolute right-0 mt-2 w-56 animate-fade-in rounded-lg border border-dark-200 bg-white py-2 shadow-lg"
                                        role="menu"
                                        aria-orientation="vertical"
                                    >
                                        <div className="border-b border-dark-100 px-4 py-2">
                                            <p className="truncate text-sm font-medium text-dark-900">
                                                {user.firstName} {user.lastName}
                                            </p>
                                            <p className="truncate text-xs text-dark-500">{user.email}</p>
                                        </div>

                                        <div className="py-1" role="group">
                                            <Link
                                                href="/dashboard"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="flex items-center gap-2 px-4 py-2 text-sm text-dark-700 transition-colors hover:bg-dark-50 focus:bg-dark-50 focus:outline-none"
                                                role="menuitem"
                                            >
                                                <User className="h-4 w-4" aria-hidden="true" />
                                                {t('nav.dashboard')}
                                            </Link>
                                            <Link
                                                href="/dashboard/billing"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="flex items-center gap-2 px-4 py-2 text-sm text-dark-700 transition-colors hover:bg-dark-50 focus:bg-dark-50 focus:outline-none"
                                                role="menuitem"
                                            >
                                                <CreditCard className="h-4 w-4" aria-hidden="true" />
                                                {t('nav.billing')}
                                            </Link>
                                            <Link
                                                href="/dashboard/settings"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="flex items-center gap-2 px-4 py-2 text-sm text-dark-700 transition-colors hover:bg-dark-50 focus:bg-dark-50 focus:outline-none"
                                                role="menuitem"
                                            >
                                                <Settings className="h-4 w-4" aria-hidden="true" />
                                                {t('nav.settings')}
                                            </Link>
                                            {/* Admin Panel Link */}
                                            {(user.role === 'admin' || user.isAdmin) && (
                                                <Link
                                                    href="/admin"
                                                    onClick={() => setIsDropdownOpen(false)}
                                                    className="flex items-center gap-2 px-4 py-2 text-sm text-dark-700 transition-colors hover:bg-dark-50 focus:bg-dark-50 focus:outline-none"
                                                    role="menuitem"
                                                >
                                                    <Shield className="h-4 w-4" aria-hidden="true" />
                                                    {locale === 'vi' ? 'Về Admin' : 'Admin Panel'}
                                                </Link>
                                            )}
                                        </div>

                                        <div className="border-t border-dark-100 py-1">
                                            <button
                                                onClick={handleLogout}
                                                className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 transition-colors hover:bg-red-50 focus:bg-red-50 focus:outline-none"
                                                role="menuitem"
                                            >
                                                <LogOut className="h-4 w-4" aria-hidden="true" />
                                                {t('auth.logout')}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <Link
                            href="/login"
                            className="flex items-center gap-2 rounded-lg border border-brand-500 px-3 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                        >
                            <User className="h-4 w-4" aria-hidden="true" />
                            <span>{t('auth.login')}/{t('auth.register')}</span>
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
}

export default Navbar;
