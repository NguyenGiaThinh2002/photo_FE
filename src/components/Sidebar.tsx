/**
 * Sidebar Component
 * Navigation sidebar cho dashboard
 */

'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
    MessageSquare,
    Image as ImageIcon,
    History,
    CreditCard,
    LayoutDashboard,
    X,
    ChevronRight,
    Sparkles,
    Settings,
    Crown,
    Calendar,
    ChevronLeft,
    Menu as MenuIcon,
    Copy,
    Check,
    Shield,
} from 'lucide-react';
import { cn } from '@/utils/helpers';
import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { billingService } from '@/services';
import { formatDate } from '@/utils/helpers';
import api from '@/services/api';
import { Link } from './LocaleLink';

// Contact link logo images from public folder
const CONTACT_LOGOS: Record<string, string> = {
    facebook: '/icon/facebook.png',
    zalo: '/icon/zalo-icon.png',
    telegram: '/icon/mes.png',
    phone: '/icon/call.png',
    email: '/icon/email.png',
    website: '/icon/Blog.png',
    messenger: '/icon/mes.png',
    instagram: '/icon/Instagram.png',
    youtube: '/icon/Youtube.png',
    tiktok: '/icon/tiktok.png',
    twitter: '/icon/Twitter.png',
    linkedin: '/icon/Blog.png',
    discord: '/icon/Blog.png',
    whatsapp: '/icon/call.png',
};

interface ContactLink {
    _id: string;
    name: string;
    icon: string;
    url: string;
    isActive: boolean;
}

interface SidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
    collapsed?: boolean;
    onToggleCollapse?: () => void;
}

export function Sidebar({ isOpen = true, onClose, collapsed = false, onToggleCollapse }: SidebarProps) {
    const t = useTranslations();
    const locale = useLocale();
    const pathname = usePathname();
    const { data: session } = useSession();
    const user = session?.user;
    const [subscription, setSubscription] = useState<any>(null);
    const [loadingSubscription, setLoadingSubscription] = useState(true);
    const [contactLinks, setContactLinks] = useState<ContactLink[]>([]);
    const [contactDialog, setContactDialog] = useState<{ open: boolean; contact: ContactLink | null }>({
        open: false,
        contact: null,
    });
    const [copied, setCopied] = useState(false);

    // Helper function to check if URL is valid
    const isValidUrl = (url: string) => {
        try {
            const pattern = /^(https?:\/\/|mailto:|tel:)/i;
            return pattern.test(url);
        } catch {
            return false;
        }
    };

    // Handle contact click
    const handleContactClick = (contact: ContactLink) => {
        if (isValidUrl(contact.url)) {
            window.open(contact.url, '_blank', 'noopener,noreferrer');
        } else {
            setContactDialog({ open: true, contact });
        }
    };

    // Copy to clipboard
    const handleCopy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error('Failed to copy:', error);
        }
    };

    // Fetch subscription info
    useEffect(() => {
        const fetchSubscription = async () => {
            try {
                setLoadingSubscription(true);
                const res = await billingService.getSubscription();
                // Support both response formats: { subscription } or { data: { subscription } }
                const sub = res.subscription || res.data?.subscription;
                setSubscription(sub);
            } catch (error) {
                console.error('[Sidebar] Error fetching subscription:', error);
            } finally {
                setLoadingSubscription(false);
            }
        };
        if (user) {
            fetchSubscription();
        } else {
            setLoadingSubscription(false);
        }
    }, [user]);

    // Fetch contact links
    useEffect(() => {
        const fetchContactLinks = async () => {
            try {
                const res = await api.get('/settings/public');
                if (res.data?.success && res.data?.data?.contactLinks) {
                    setContactLinks(res.data.data.contactLinks);
                }
            } catch (error) {
                console.error('[Sidebar] Error fetching contact links:', error);
            }
        };
        fetchContactLinks();
    }, []);

    // Use subscription plan (more accurate) or fallback to user plan
    const currentPlan = subscription?.plan || user?.plan || 'free';
    const isPaidPlan = currentPlan !== 'free';
    const planName = currentPlan === 'basic' ? 'Basic'
        : currentPlan === 'pro' ? 'Pro'
            : currentPlan === 'premium' ? 'Premium'
                : currentPlan === 'enterprise' ? 'Enterprise'
                    : null;

    const menuItems = [
        {
            title: t('nav.dashboard'),
            href: '/dashboard',
            icon: LayoutDashboard,
        },
        {
            title: t('nav.aiTools'),
            items: [
                { title: t('generativeFill.title'), href: '/dashboard/ai/generative-fill', icon: Sparkles },
                { title: t('nav.image'), href: '/dashboard/ai/image', icon: ImageIcon },
                { title: t('nav.chat'), href: '/dashboard/ai/chat', icon: MessageSquare },
            ],
        },
        {
            title: t('nav.history'),
            items: [
                { title: t('history.image'), href: '/dashboard/history/image', icon: ImageIcon },
            ],
        },
        {
            title: t('nav.billing'),
            items: [
                { title: t('billing.title'), href: '/dashboard/billing', icon: CreditCard },
            ],
        },
        {
            title: t('nav.settings'),
            href: '/dashboard/settings',
            icon: Settings,
        },
    ];

    // Add admin menu item if user is admin
    const isAdmin = user?.role === 'admin' || user?.isAdmin;
    if (isAdmin) {
        menuItems.push({
            title: t('nav.adminPanel'),
            href: '/admin',
            icon: Shield,
        });
    }

    // Helper to get pathname without locale prefix
    const getPathWithoutLocale = (path: string) => {
        const segments = path.split('/');
        if (['vi', 'en'].includes(segments[1])) {
            segments.splice(1, 1);
        }
        return segments.join('/') || '/';
    };

    const pathWithoutLocale = getPathWithoutLocale(pathname);

    const isActive = (href: string) => {
        if (href === '/dashboard') {
            return pathWithoutLocale === '/dashboard';
        }
        return pathWithoutLocale.startsWith(href);
    };

    const sidebarContent = (
        <div className="flex h-full flex-col">
            {/* Close button (mobile) */}
            <div className="flex h-16 items-center justify-between border-b border-dark-200 px-4 lg:hidden">
                <span className="text-lg font-bold text-dark-900">{t('nav.menu')}</span>
                <button
                    onClick={onClose}
                    className="rounded-lg p-2 text-dark-500 hover:bg-dark-100"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Toggle button (desktop) */}
            <div className="hidden lg:flex h-16 items-center justify-between border-b border-dark-200 px-4">
                {!collapsed && <span className="text-lg font-bold text-dark-900">{t('nav.menu')}</span>}
                <button
                    onClick={onToggleCollapse}
                    className="rounded-lg p-2 text-dark-500 hover:bg-dark-100 transition-all"
                    title={collapsed ? (locale === 'vi' ? 'Mở rộng' : 'Expand') : (locale === 'vi' ? 'Thu gọn' : 'Collapse')}
                >
                    {collapsed ? <MenuIcon className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto p-4">
                {menuItems.map((section, idx) => (
                    <div key={idx} className="mb-6">
                        {section.href ? (
                            // Single item
                            <Link
                                href={section.href}
                                onClick={onClose}
                                className={cn(
                                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                                    isActive(section.href)
                                        ? 'bg-brand-50 text-brand-600'
                                        : 'text-dark-600 hover:bg-dark-50 hover:text-dark-900',
                                    collapsed && 'justify-center'
                                )}
                                title={collapsed ? section.title : undefined}
                            >
                                {section.icon && <section.icon className="h-5 w-5" />}
                                {!collapsed && section.title}
                            </Link>
                        ) : (
                            // Section with items
                            <>
                                {!collapsed && (
                                    <h3 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-dark-400">
                                        {section.title}
                                    </h3>
                                )}
                                <div className="space-y-1">
                                    {section.items?.map((item) => (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={onClose}
                                            className={cn(
                                                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                                                isActive(item.href)
                                                    ? 'bg-brand-50 text-brand-600'
                                                    : 'text-dark-600 hover:bg-dark-50 hover:text-dark-900',
                                                collapsed && 'justify-center'
                                            )}
                                            title={collapsed ? item.title : undefined}
                                        >
                                            <item.icon className="h-5 w-5" />
                                            {!collapsed && (
                                                <>
                                                    {item.title}
                                                    {isActive(item.href) && (
                                                        <ChevronRight className="ml-auto h-4 w-4" />
                                                    )}
                                                </>
                                            )}
                                        </Link>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                ))}
            </nav>

            {/* Contact Links Section */}
            {!collapsed && contactLinks.length > 0 && (
                <div className="border-t border-dark-200 px-4 py-3">
                    <h3 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-dark-400">
                        {t('common.contact')}
                    </h3>
                    <div className="flex flex-wrap gap-3 px-3">
                        {contactLinks.map((contact) => {
                            const logoSrc = CONTACT_LOGOS[contact.icon] || '/icon/Blog.png';
                            const iconLabel = contact.icon.charAt(0).toUpperCase() + contact.icon.slice(1);
                            return (
                                <button
                                    key={contact._id}
                                    onClick={() => handleContactClick(contact)}
                                    className="flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 hover:scale-110 hover:shadow-lg bg-white shadow-md overflow-hidden cursor-pointer border border-gray-100 p-2"
                                    title={iconLabel}
                                >
                                    <Image
                                        src={logoSrc}
                                        alt={iconLabel}
                                        width={24}
                                        height={24}
                                        className="object-contain w-6 h-6"
                                    />
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Upgrade banner / Plan info */}
            {!collapsed && (
                <div className="border-t border-dark-200 p-4">
                    <div className="min-h-[140px]">
                        {loadingSubscription ? (
                            // Loading state
                            <div className="rounded-lg bg-dark-100 p-4 animate-pulse">
                                <div className="h-4 bg-dark-200 rounded w-3/4 mb-2"></div>
                                <div className="h-3 bg-dark-200 rounded w-1/2"></div>
                            </div>
                        ) : isPaidPlan && planName ? (
                            // Show current plan info for paid users
                            <div className="rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 p-4 text-white">
                                <div className="flex items-center gap-2">
                                    <Crown className="h-5 w-5" />
                                    <h4 className="font-semibold">{t('billing.currentPlan')} {planName}</h4>
                                </div>
                                {subscription?.planExpiresAt && (
                                    <div className="mt-2 flex items-center gap-2 text-sm text-amber-100">
                                        <Calendar className="h-4 w-4" />
                                        <span>
                                            {t('billing.expiresOn')}: {formatDate(subscription.planExpiresAt)}
                                        </span>
                                    </div>
                                )}
                                {subscription?.planDaysRemaining !== undefined && subscription.planDaysRemaining > 0 && (
                                    <p className="mt-1 text-sm text-amber-100">
                                        {subscription.planDaysRemaining} {t('billing.daysLeft')}
                                    </p>
                                )}
                                <Link
                                    href="/dashboard/billing"
                                    onClick={onClose}
                                    className="mt-3 block rounded-lg bg-white/20 px-4 py-2 text-center text-sm font-medium text-white hover:bg-white/30"
                                >
                                    {t('billing.manageSubscription')}
                                </Link>
                            </div>
                        ) : (
                            // Show upgrade banner for free users
                            <div className="rounded-lg bg-gradient-to-br from-[#37a37f] to-[#2d8a6b] p-4 text-white">
                                <h4 className="font-semibold">{t('dashboard.plan.upgrade')} Pro</h4>
                                <p className="mt-1 text-sm text-emerald-100">
                                    {t('billing.features')}
                                </p>
                                <Link
                                    href="/dashboard/billing"
                                    onClick={onClose}
                                    className="mt-3 block rounded-lg bg-white px-4 py-2 text-center text-sm font-medium text-[#37a37f] hover:bg-emerald-50"
                                >
                                    {t('common.viewAll')}
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <>
            {/* Desktop sidebar */}
            <aside className={cn(
                "hidden h-screen flex-shrink-0 border-r border-dark-200 bg-white lg:block transition-all duration-300",
                collapsed ? "w-20" : "w-64"
            )}>
                {sidebarContent}
            </aside>

            {/* Mobile sidebar overlay */}
            {isOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/50"
                        onClick={onClose}
                    />

                    {/* Sidebar */}
                    <aside className="absolute left-0 top-0 h-full w-72 animate-slide-up bg-white shadow-xl">
                        {sidebarContent}
                    </aside>
                </div>
            )}

            {/* Contact Info Dialog */}
            {contactDialog.open && contactDialog.contact && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setContactDialog({ open: false, contact: null })}
                    />

                    {/* Dialog */}
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-dark-200">
                            <div className="flex items-center gap-3">
                                <Image
                                    src={CONTACT_LOGOS[contactDialog.contact.icon] || '/icon/Blog.png'}
                                    alt={contactDialog.contact.name}
                                    width={32}
                                    height={32}
                                    className="rounded-lg"
                                />
                                <h3 className="font-semibold text-dark-900">
                                    {contactDialog.contact.name || contactDialog.contact.icon.charAt(0).toUpperCase() + contactDialog.contact.icon.slice(1)}
                                </h3>
                            </div>
                            <button
                                onClick={() => setContactDialog({ open: false, contact: null })}
                                className="p-1.5 rounded-lg hover:bg-dark-100 transition-colors"
                            >
                                <X className="w-5 h-5 text-dark-500" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-4">
                            <p className="text-sm text-dark-500 mb-3">
                                {t('common.contactInfo')}
                            </p>
                            <div className="flex items-center gap-2 p-3 bg-dark-50 rounded-xl">
                                <span className="flex-1 font-medium text-dark-800 break-all">
                                    {contactDialog.contact.url}
                                </span>
                                <button
                                    onClick={() => handleCopy(contactDialog.contact!.url)}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                                        copied
                                            ? "bg-green-100 text-green-700"
                                            : "bg-brand-500 text-white hover:bg-brand-600"
                                    )}
                                >
                                    {copied ? (
                                        <>
                                            <Check className="w-4 h-4" />
                                            {t('chat.copied')}
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-4 h-4" />
                                            {t('chat.copyMessage')}
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Footer hint */}
                        <div className="px-4 pb-4">
                            <p className="text-xs text-dark-400 text-center">
                                {t('common.copyContactInfo')}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default Sidebar;
