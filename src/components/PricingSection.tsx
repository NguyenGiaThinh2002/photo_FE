/**
 * PricingSection Component
 * Component hiển thị các gói dịch vụ - dùng cho cả Landing page và Dashboard
 */

'use client';

import { useEffect, useState, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import {
    Check,
    X,
    Crown,
    Zap,
    Sparkles,
    Star,
    RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { billingService } from '@/services';
import { Plan } from '@/types';
import { Loading, Button } from '@/components';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/utils/helpers';

// Định nghĩa các tab thời hạn
const DURATION_TABS = [
    { id: 1, label: 'Gói 1 Tháng', labelEn: '1 Month' },
    { id: 3, label: 'Gói 3 Tháng', labelEn: '3 Months' },
    { id: 6, label: 'Gói 6 Tháng', labelEn: '6 Months' },
    { id: 12, label: 'Gói Hàng Năm', labelEn: 'Yearly' },
];

interface PricingSectionProps {
    showTitle?: boolean;
    className?: string;
    variant?: 'landing' | 'dashboard';
}

export default function PricingSection({
    showTitle = true,
    className = '',
    variant = 'dashboard'
}: PricingSectionProps) {
    const locale = useLocale();
    const router = useRouter();
    const { user, isAuthenticated } = useAuthStore();
    const [plans, setPlans] = useState<Plan[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
    const [selectedDuration, setSelectedDuration] = useState(1);
    const [hasLoaded, setHasLoaded] = useState(false);

    useEffect(() => {
        // Only load once to prevent continuous fetching
        if (!hasLoaded) {
            loadPlans();
        }
    }, [hasLoaded]);

    const loadPlans = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await billingService.getPlans();
            const allPlans = response.data?.plans || response.plans || [];
            setPlans(allPlans);
        } catch (err) {
            console.error('Failed to load plans:', err);
            setError(locale === 'vi' ? 'Không thể tải danh sách gói' : 'Failed to load plans');
        } finally {
            setLoading(false);
            setHasLoaded(true);
        }
    };

    // Lấy danh sách các duration có plans (không bao gồm free)
    const availableDurations = useMemo(() => {
        const durations = new Set<number>();
        plans.forEach(p => {
            if (p.tier !== 'free' && p.slug !== 'free' && p.durationMonths) {
                durations.add(p.durationMonths);
            }
        });
        return Array.from(durations).sort((a, b) => a - b);
    }, [plans]);

    // Lọc tabs theo duration có sẵn
    const activeTabs = useMemo(() => {
        if (availableDurations.length === 0) return DURATION_TABS;
        return DURATION_TABS.filter(tab => availableDurations.includes(tab.id));
    }, [availableDurations]);

    // Set default duration khi data load xong
    useEffect(() => {
        if (availableDurations.length > 0 && !availableDurations.includes(selectedDuration)) {
            setSelectedDuration(availableDurations[0]);
        }
    }, [availableDurations, selectedDuration]);

    // Lọc plans theo duration được chọn
    const filteredPlans = useMemo(() => {
        // Luôn có gói Free
        const freePlan = plans.find(p => p.tier === 'free' || p.slug === 'free');

        // Lọc các gói theo durationMonths
        const durationPlans = plans.filter(
            p => p.durationMonths === selectedDuration && p.tier !== 'free' && p.slug !== 'free'
        );

        // Sắp xếp: Free -> Basic -> Pro -> Premium
        const tierOrder = ['free', 'basic', 'pro', 'premium'];
        const sorted = [...(freePlan ? [freePlan] : []), ...durationPlans].sort((a, b) => {
            const aIdx = tierOrder.indexOf(a.tier || 'free');
            const bIdx = tierOrder.indexOf(b.tier || 'free');
            return aIdx - bIdx;
        });

        return sorted;
    }, [plans, selectedDuration]);

    const handleCheckout = async (planSlug: string) => {
        // Nếu chưa đăng nhập, chuyển đến trang login
        if (!isAuthenticated) {
            router.push(`/${locale}/login?redirect=pricing`);
            return;
        }

        try {
            setCheckoutLoading(planSlug);
            const response = await billingService.createCheckout({ plan: planSlug });
            if (response.data?.checkoutUrl) {
                window.location.href = response.data.checkoutUrl;
            }
        } catch (error: any) {
            toast.error(error.message || (locale === 'vi' ? 'Lỗi tạo checkout' : 'Checkout error'));
        } finally {
            setCheckoutLoading(null);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('vi-VN').format(price);
    };

    const getPlanIcon = (tier?: string) => {
        switch (tier) {
            case 'premium':
                return <Crown className="h-6 w-6" />;
            case 'pro':
                return <Zap className="h-6 w-6" />;
            case 'basic':
                return <Sparkles className="h-6 w-6" />;
            default:
                return <Sparkles className="h-6 w-6" />;
        }
    };

    const getTierGradient = (tier?: string) => {
        switch (tier) {
            case 'premium':
                return 'from-amber-500 to-orange-500';
            case 'pro':
                return 'from-violet-500 to-purple-600';
            case 'basic':
                return 'from-blue-500 to-cyan-500';
            default:
                return 'from-gray-400 to-gray-500';
        }
    };

    if (loading) {
        return (
            <div className="flex h-[40vh] items-center justify-center">
                <Loading size="lg" />
            </div>
        );
    }

    return (
        <section className={cn('py-12 sm:py-16 px-4 sm:px-6 lg:px-8', className)} id="pricing">
            <div className="mx-auto max-w-7xl 2xl:max-w-[1400px]">
                {/* Header */}
                {showTitle && (
                    <div className="text-center mb-10">
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
                            {locale === 'vi' ? 'Bảng giá dịch vụ' : 'Pricing Plans'}
                        </h2>
                        <p className="mt-3 text-lg text-gray-600">
                            {locale === 'vi'
                                ? 'Chọn gói phù hợp với nhu cầu của bạn'
                                : 'Choose the plan that fits your needs'}
                        </p>
                    </div>
                )}

                {/* Duration Tabs */}
                {activeTabs.length >= 1 && (
                    <div className="flex justify-center mb-10">
                        <div className="inline-flex flex-wrap justify-center gap-1 rounded-xl bg-gray-100 p-1.5 shadow-inner">
                            {activeTabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setSelectedDuration(tab.id)}
                                    className={cn(
                                        'px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                                        selectedDuration === tab.id
                                            ? 'bg-white text-gray-900 shadow-md'
                                            : 'text-gray-600 hover:text-gray-900'
                                    )}
                                >
                                    {locale === 'vi' ? tab.label : tab.labelEn}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Plans Grid */}
                <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 max-w-7xl mx-auto">
                    {filteredPlans.map((plan) => {
                        const price = plan.pricing?.monthly || 0;
                        const isFree = plan.tier === 'free' || plan.slug === 'free';
                        const isPopular = plan.isPopular;
                        // Check if this is the user's current plan tier (for renewal)
                        const isCurrentTier = user?.plan === plan.tier || user?.plan === plan.slug;
                        // For free plan, show "Current Plan" only if user is on free
                        // For paid plans, show "Renew" button if user is on same tier
                        const showRenewButton = !isFree && isCurrentTier;

                        return (
                            <div
                                key={plan._id || plan.slug}
                                className={cn(
                                    'relative flex flex-col rounded-2xl bg-white border-2 overflow-hidden transition-all duration-300 hover:shadow-xl',
                                    isPopular
                                        ? 'border-violet-500 shadow-lg shadow-violet-500/20 scale-[1.02] z-10'
                                        : 'border-gray-200 hover:border-gray-300',
                                    isCurrentTier && 'ring-2 ring-green-500'
                                )}
                            >
                                {/* Popular Badge */}
                                {isPopular && (
                                    <div className="absolute top-0 left-0 right-0">
                                        <div className="bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm font-medium py-2 text-center flex items-center justify-center gap-1.5">
                                            <Star className="h-4 w-4 fill-white" />
                                            {locale === 'vi' ? 'Phổ Biến Nhất' : 'Most Popular'}
                                        </div>
                                    </div>
                                )}

                                <div className={cn('p-6 flex-1 flex flex-col', isPopular && 'pt-14')}>
                                    {/* Plan Icon & Name */}
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className={cn(
                                            'flex h-12 w-12 items-center justify-center rounded-xl text-white bg-gradient-to-br',
                                            getTierGradient(plan.tier)
                                        )}>
                                            {getPlanIcon(plan.tier)}
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-gray-900">
                                                {locale === 'vi' ? plan.name : (plan.nameEn || plan.name)}
                                            </h3>
                                            {!isFree && plan.durationMonths && (
                                                <p className="text-sm text-gray-500">
                                                    {plan.durationMonths === 12
                                                        ? (locale === 'vi' ? '12 tháng' : '12 months')
                                                        : `${plan.durationMonths} ${locale === 'vi' ? 'tháng' : plan.durationMonths === 1 ? 'month' : 'months'}`}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Price */}
                                    <div className="mb-6">
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-3xl font-bold text-gray-900">
                                                {isFree ? (locale === 'vi' ? 'Miễn phí' : 'Free') : formatPrice(price)}
                                            </span>
                                            {!isFree && <span className="text-gray-500 text-lg">₫</span>}
                                        </div>
                                        {isFree ? (
                                            <p className="text-sm text-gray-500 mt-1">
                                                {locale === 'vi' ? 'Mãi mãi' : 'Forever'}
                                            </p>
                                        ) : plan.durationMonths ? (
                                            <p className="text-sm text-gray-500 mt-1">
                                                /{plan.durationMonths === 12
                                                    ? (locale === 'vi' ? 'năm' : 'year')
                                                    : `${plan.durationMonths} ${locale === 'vi' ? 'tháng' : plan.durationMonths === 1 ? 'month' : 'months'}`}
                                            </p>
                                        ) : null}
                                    </div>

                                    {/* Features */}
                                    <ul className="space-y-3 flex-1">
                                        {(locale === 'vi'
                                            ? plan.displayFeatures
                                            : (plan.displayFeaturesEn && plan.displayFeaturesEn.length > 0 ? plan.displayFeaturesEn : plan.displayFeatures)
                                        )?.slice(0, 6).map((feature, idx) => {
                                            const text = typeof feature === 'string' ? feature : feature.text;
                                            const included = typeof feature === 'string' ? true : feature.included !== false;

                                            return (
                                                <li key={idx} className="flex items-start gap-3">
                                                    {included ? (
                                                        <div className="flex-shrink-0 w-5 h-5 rounded-full bg-green-100 flex items-center justify-center">
                                                            <Check className="h-3 w-3 text-green-600" />
                                                        </div>
                                                    ) : (
                                                        <div className="flex-shrink-0 w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center">
                                                            <X className="h-3 w-3 text-gray-400" />
                                                        </div>
                                                    )}
                                                    <span className={cn(
                                                        'text-sm',
                                                        included ? 'text-gray-700' : 'text-gray-400'
                                                    )}>
                                                        {text}
                                                    </span>
                                                </li>
                                            );
                                        })}
                                    </ul>

                                    {/* CTA Button */}
                                    <div className="mt-6 pt-4 border-t border-gray-100">
                                        {isFree ? (
                                            isCurrentTier ? (
                                                <Button className="w-full" disabled variant="outline">
                                                    {locale === 'vi' ? 'Gói hiện tại' : 'Current Plan'}
                                                </Button>
                                            ) : (
                                                <Button className="w-full" variant="outline" disabled>
                                                    {locale === 'vi' ? 'Gói miễn phí' : 'Free Plan'}
                                                </Button>
                                            )
                                        ) : showRenewButton ? (
                                            <Button
                                                className={cn(
                                                    'w-full',
                                                    isPopular && 'bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700'
                                                )}
                                                variant="primary"
                                                onClick={() => handleCheckout(plan.slug)}
                                                isLoading={checkoutLoading === plan.slug}
                                            >
                                                <RefreshCw className="mr-2 h-4 w-4" />
                                                {locale === 'vi' ? 'Gia hạn gói' : 'Renew Plan'}
                                            </Button>
                                        ) : (
                                            <Button
                                                className={cn(
                                                    'w-full',
                                                    isPopular && 'bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700'
                                                )}
                                                variant={isPopular ? 'primary' : 'outline'}
                                                onClick={() => handleCheckout(plan.slug)}
                                                isLoading={checkoutLoading === plan.slug}
                                            >
                                                {locale === 'vi' ? 'Chọn gói này' : 'Get Started'}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* No plans message */}
                {filteredPlans.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-gray-500">
                            {locale === 'vi'
                                ? 'Chưa có gói dịch vụ nào cho thời hạn này'
                                : 'No plans available for this duration'}
                        </p>
                    </div>
                )}

                {/* Bottom Info */}
                <div className="mt-12 text-center">
                    <p className="text-gray-500 text-sm">
                        {locale === 'vi'
                            ? '✨ Tất cả các gói đều bao gồm hỗ trợ qua email và cập nhật miễn phí'
                            : '✨ All plans include email support and free updates'}
                    </p>
                </div>
            </div>
        </section>
    );
}
