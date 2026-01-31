/**
 * Billing Page
 * Trang thanh toán và quản lý gói đăng ký
 */

'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import {
    CreditCard,
    Check,
    Crown,
    Zap,
    Sparkles,
    ExternalLink,
    AlertCircle,
    Receipt,
    BarChart3,
    Download,
    RefreshCw,
    MessageSquare,
    Image as ImageIcon,
    ArrowRight,
    Wand2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { billingService } from '@/services';
import { Plan, Subscription } from '@/types';
import { Loading, Button } from '@/components';
import { useAuthStore } from '@/stores/auth.store';
import { formatCurrency, formatDate } from '@/utils/helpers';
import { cn } from '@/utils/helpers';

interface Invoice {
    id: string;
    number: string;
    amount: number;
    currency: string;
    status: string;
    description: string;
    createdAt: string;
    paidAt: string | null;
    invoicePdf: string | null;
    hostedUrl: string | null;
}

interface UsageData {
    plan: string;
    images: { used: number; limit: number; percentage: number };
    chatRequests: { used: number; limit: number; percentage: number; isUnlimited: boolean };
    generativeFills?: { used: number; limit: number; percentage: number };
    resetDate: string | null;
}

// Duration tabs
const DURATION_TABS = [
    { id: 1, label: 'Gói 1 Tháng', labelEn: '1 Month' },
    { id: 3, label: 'Gói 3 Tháng', labelEn: '3 Months' },
    { id: 6, label: 'Gói 6 Tháng', labelEn: '6 Months' },
    { id: 12, label: 'Gói Hàng Năm', labelEn: 'Yearly' },
];

export default function BillingPage() {
    const t = useTranslations();
    const locale = useLocale();
    const { user } = useAuthStore();
    const [plans, setPlans] = useState<Plan[]>([]);
    const [subscription, setSubscription] = useState<Subscription | null>(null);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [usage, setUsage] = useState<UsageData | null>(null);
    const [loading, setLoading] = useState(true);
    const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'plans' | 'usage' | 'invoices'>('plans');
    const [selectedDuration, setSelectedDuration] = useState(1);

    // Filter plans by duration
    const filteredPlans = useMemo(() => {
        const freePlan = plans.find(p => (p as any).tier === 'free' || p.slug === 'free');
        const durationPlans = plans.filter(
            p => (p as any).durationMonths === selectedDuration && (p as any).tier !== 'free'
        );
        const tierOrder = ['free', 'basic', 'pro', 'premium'];
        const sorted = [...(freePlan ? [freePlan] : []), ...durationPlans].sort((a, b) => {
            const aIdx = tierOrder.indexOf((a as any).tier || 'free');
            const bIdx = tierOrder.indexOf((b as any).tier || 'free');
            return aIdx - bIdx;
        });
        return sorted;
    }, [plans, selectedDuration]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [plansRes, subRes, invoicesRes, usageRes] = await Promise.all([
                billingService.getPlans(),
                billingService.getSubscription(),
                billingService.getInvoices(10).catch(() => ({ data: { invoices: [] } })),
                billingService.getUsageInfo().catch(() => ({ data: { usage: null } })),
            ]);
            setPlans(plansRes.data?.plans || plansRes.plans || []);
            // Support both response formats
            setSubscription(subRes.subscription || subRes.data?.subscription || null);
            setInvoices(invoicesRes.data?.invoices || []);
            setUsage(usageRes.data?.usage || null);
        } catch (error) {
            toast.error(locale === 'vi' ? 'Không thể tải dữ liệu' : 'Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    const handleCheckout = async (planSlug: string) => {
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

    const handleManageSubscription = () => {
        // Chuyển sang tab Usage để xem chi tiết sử dụng
        setActiveTab('usage');
        // Smooth scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const getPlanIcon = (name: string) => {
        switch (name?.toLowerCase()) {
            case 'pro':
                return <Zap className="h-6 w-6" />;
            case 'basic':
                return <Sparkles className="h-6 w-6" />;
            case 'premium':
                return <Crown className="h-6 w-6" />;
            case 'enterprise':
                return <Crown className="h-6 w-6" />;
            default:
                return <Sparkles className="h-6 w-6" />;
        }
    };

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
            paid: { color: 'bg-green-100 text-green-700', text: locale === 'vi' ? 'Đã thanh toán' : 'Paid' },
            open: { color: 'bg-yellow-100 text-yellow-700', text: locale === 'vi' ? 'Chờ thanh toán' : 'Pending' },
            void: { color: 'bg-gray-100 text-gray-700', text: locale === 'vi' ? 'Đã hủy' : 'Void' },
        };
        const config = statusMap[status] || { color: 'bg-gray-100 text-gray-700', text: status };
        return <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>{config.text}</span>;
    };

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <Loading size="lg" />
            </div>
        );
    }

    return (
        <div className="p-3 sm:p-4 md:p-6 lg:p-8 space-y-4 sm:space-y-6 lg:space-y-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-dark-900">
                        {locale === 'vi' ? 'Thanh toán & Gói dịch vụ' : 'Billing & Subscription'}
                    </h1>
                    <p className="mt-1 text-sm sm:text-base text-dark-600">
                        {locale === 'vi' ? 'Quản lý gói đăng ký và xem lịch sử thanh toán' : 'Manage your subscription and view payment history'}
                    </p>
                </div>
                <Link href="/dashboard/pricing" className="self-start sm:self-auto">
                    <Button variant="primary" className="gap-2 text-sm sm:text-base">
                        <Sparkles className="h-4 w-4" />
                        <span className="hidden xs:inline">{locale === 'vi' ? 'Xem tất cả gói' : 'View All Plans'}</span>
                        <span className="xs:hidden">{locale === 'vi' ? 'Xem gói' : 'Plans'}</span>
                        <ArrowRight className="h-4 w-4" />
                    </Button>
                </Link>
            </div>

            {/* Current Subscription */}
            {subscription && (
                <div className="rounded-xl border border-dark-200 bg-gradient-to-r from-brand-50 to-orange-50 p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3 sm:gap-4">
                            <div className={cn(
                                'flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl flex-shrink-0',
                                subscription.plan === 'pro' ? 'bg-brand-500 text-white'
                                    : subscription.plan === 'enterprise' ? 'bg-amber-500 text-white'
                                        : 'bg-gray-200 text-gray-600'
                            )}>
                                {getPlanIcon(subscription.plan)}
                            </div>
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-lg sm:text-xl font-bold capitalize text-dark-900">
                                        {locale === 'vi' ? 'Gói ' : ''}{subscription.plan}
                                    </h3>
                                    {subscription.plan !== 'free' && (
                                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 whitespace-nowrap">
                                            {locale === 'vi' ? 'Đang hoạt động' : 'Active'}
                                        </span>
                                    )}
                                    {/* Hiển thị effective plan nếu khác plan hiện tại */}
                                    {user?.effectivePlan && user.effectivePlan !== subscription.plan && (
                                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700 whitespace-nowrap">
                                            {locale === 'vi' ? `Quyền ${user.effectivePlan}` : `${user.effectivePlan} perks`}
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-dark-500">
                                    {subscription.plan === 'free'
                                        ? (locale === 'vi' ? 'Gói miễn phí' : 'Free plan')
                                        : subscription.currentPeriodEnd
                                            ? `${locale === 'vi' ? 'Gia hạn vào' : 'Renews on'} ${formatDate(subscription.currentPeriodEnd)}`
                                            : subscription.planExpiresAt
                                                ? (locale === 'vi' ? `Gói ${subscription.billingPeriod === 'monthly' ? '1 tháng' : 'hàng năm'}` : `${subscription.billingPeriod === 'monthly' ? 'Monthly' : 'Yearly'} plan`)
                                                : (locale === 'vi' ? 'Gói trả phí' : 'Paid plan')}
                                </p>
                                {/* Hiển thị hạn sử dụng gói */}
                                {subscription.planExpiresAt && (
                                    <p className={cn(
                                        "text-sm mt-1",
                                        subscription.isPlanExpired
                                            ? "text-red-600 font-medium"
                                            : (subscription.planDaysRemaining && subscription.planDaysRemaining <= 7)
                                                ? "text-amber-600"
                                                : "text-blue-600"
                                    )}>
                                        {subscription.isPlanExpired
                                            ? (locale === 'vi' ? '⚠️ Gói đã hết hạn' : '⚠️ Plan expired')
                                            : `${locale === 'vi' ? '📅 Hết hạn:' : '📅 Expires:'} ${formatDate(subscription.planExpiresAt)} (${subscription.planDaysRemaining} ${locale === 'vi' ? 'ngày còn lại' : 'days left'})`
                                        }
                                    </p>
                                )}
                            </div>
                        </div>
                        {subscription.plan !== 'free' && (
                            <Button variant="outline" onClick={handleManageSubscription} className="w-full sm:w-auto justify-center">
                                <ExternalLink className="mr-2 h-4 w-4" />
                                {locale === 'vi' ? 'Quản lý' : 'Manage'}
                            </Button>
                        )}
                    </div>
                </div>
            )}

            {/* Tabs */}
            <div className="border-b border-dark-200 -mx-3 sm:mx-0 px-3 sm:px-0">
                <nav className="flex gap-4 sm:gap-6 overflow-x-auto scrollbar-hide pb-px">
                    {[
                        { id: 'plans', icon: CreditCard, label: locale === 'vi' ? 'Gói dịch vụ' : 'Plans' },
                        { id: 'usage', icon: BarChart3, label: locale === 'vi' ? 'Sử dụng' : 'Usage' },
                        { id: 'invoices', icon: Receipt, label: locale === 'vi' ? 'Hóa đơn' : 'Invoices' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={cn(
                                'flex items-center gap-1.5 sm:gap-2 border-b-2 px-1 py-3 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0',
                                activeTab === tab.id
                                    ? 'border-brand-500 text-brand-500'
                                    : 'border-transparent text-dark-500 hover:text-dark-700'
                            )}
                        >
                            <tab.icon className="h-4 w-4" />
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Plans Tab */}
            {activeTab === 'plans' && (
                <div className="space-y-4 sm:space-y-6">
                    {/* Duration Selector */}
                    <div className="flex justify-start sm:justify-center -mx-3 sm:mx-0 px-3 sm:px-0 overflow-x-auto scrollbar-hide">
                        <div className="inline-flex rounded-xl bg-gray-100 p-1 sm:p-1.5 shadow-inner flex-shrink-0">
                            {DURATION_TABS.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setSelectedDuration(tab.id)}
                                    className={cn(
                                        'px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap',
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

                    {/* Plans Grid */}
                    <div className="grid gap-2.5 sm:gap-4 grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredPlans.map((plan) => {
                            const isCurrentPlan = subscription?.plan === plan.slug || (subscription?.plan === (plan as any).tier);
                            const isPro = (plan as any).tier === 'pro';
                            const planPrice = plan.pricing?.monthly || plan.priceMonthly || plan.price || 0;

                            return (
                                <div
                                    key={plan._id || plan.slug}
                                    className={cn(
                                        'relative flex flex-col overflow-hidden rounded-xl sm:rounded-2xl border p-4 sm:p-5 transition-all hover:shadow-lg',
                                        isPro ? 'border-brand-500 shadow-md ring-1 ring-brand-500/20' : 'border-dark-200',
                                        isCurrentPlan && 'bg-brand-50/50'
                                    )}
                                >
                                    {isPro && (
                                        <div className="absolute right-0 top-0 rounded-bl-lg sm:rounded-bl-xl bg-gradient-to-r from-brand-500 to-orange-500 px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium text-white">
                                            {locale === 'vi' ? 'Phổ biến' : 'Popular'}
                                        </div>
                                    )}

                                    <div className={cn(
                                        'flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg sm:rounded-xl',
                                        isPro ? 'bg-brand-100 text-brand-500' : 'bg-dark-100 text-dark-600'
                                    )}>
                                        {React.cloneElement(getPlanIcon(plan.name), { className: 'h-4 w-4 sm:h-6 sm:w-6' })}
                                    </div>

                                    <h3 className="mt-2 sm:mt-3 text-base sm:text-lg font-semibold text-dark-900 text-center">{plan.name}</h3>

                                    <div className="mt-1.5 sm:mt-2">
                                        <span className="text-xl sm:text-2xl font-bold text-dark-900">
                                            {formatCurrency(planPrice, 'VND')}
                                        </span>
                                        {planPrice > 0 && (
                                            <span className="text-xs sm:text-sm text-dark-500">
                                                /{(plan as any).durationMonths > 0
                                                    ? `${(plan as any).durationMonths} ${locale === 'vi' ? 'tháng' : (plan as any).durationMonths === 1 ? 'month' : 'months'}`
                                                    : (locale === 'vi' ? 'vĩnh viễn' : 'forever')}
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-dark-600 line-clamp-2">{plan.description}</p>

                                    <ul className="mt-3 sm:mt-4 flex-1 space-y-1.5 sm:space-y-2">
                                        {Array.isArray(plan.displayFeatures) && plan.displayFeatures.map((feature, idx) => {
                                            const featureText = typeof feature === 'string' ? feature : feature.text;
                                            const included = typeof feature === 'string' ? true : feature.included !== false;
                                            return <PlanFeature key={idx} text={featureText} included={included} />;
                                        })}
                                    </ul>

                                    <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-dark-100">
                                        {planPrice === 0 ? (
                                            isCurrentPlan ? (
                                                <Button className="w-full text-xs sm:text-sm py-2 sm:py-2.5" variant="ghost" disabled>
                                                    {locale === 'vi' ? 'Gói miễn phí' : 'Free Plan'}
                                                </Button>
                                            ) : (
                                                <Button className="w-full text-xs sm:text-sm py-2 sm:py-2.5" variant="ghost" disabled>
                                                    {locale === 'vi' ? 'Gói miễn phí' : 'Free Plan'}
                                                </Button>
                                            )
                                        ) : isCurrentPlan ? (
                                            <Button
                                                className="w-full text-xs sm:text-sm py-2 sm:py-2.5"
                                                variant="primary"
                                                onClick={() => handleCheckout(plan.slug)}
                                                isLoading={checkoutLoading === plan.slug}
                                            >
                                                <RefreshCw className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                                {locale === 'vi' ? 'Gia hạn' : 'Renew'}
                                            </Button>
                                        ) : (
                                            <Button
                                                className="w-full text-xs sm:text-sm py-2 sm:py-2.5"
                                                variant={isPro ? 'primary' : 'outline'}
                                                onClick={() => handleCheckout(plan.slug)}
                                                isLoading={checkoutLoading === plan.slug}
                                            >
                                                {locale === 'vi' ? 'Nâng cấp' : 'Upgrade'}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Usage Tab */}
            {activeTab === 'usage' && usage && (
                <div className="space-y-4 sm:space-y-6">
                    {/* Hiển thị thông tin gói đang dùng */}
                    <div className="rounded-xl border border-dark-200 bg-white p-4 sm:p-6">
                        <div className="flex items-center gap-3 sm:gap-4">
                            <div className={cn(
                                'flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg sm:rounded-xl flex-shrink-0',
                                usage.plan === 'premium' ? 'bg-yellow-100 text-yellow-600' :
                                    usage.plan === 'pro' ? 'bg-purple-100 text-purple-600' :
                                        usage.plan === 'basic' ? 'bg-blue-100 text-blue-600' :
                                            'bg-gray-100 text-gray-600'
                            )}>
                                {getPlanIcon(usage.plan)}
                            </div>
                            <div>
                                <h3 className="text-base sm:text-lg font-bold capitalize text-dark-900">
                                    {locale === 'vi' ? 'Gói ' : ''}{usage.plan === 'free' ? (locale === 'vi' ? 'Miễn phí' : 'Free') :
                                        usage.plan === 'basic' ? 'Basic' :
                                            usage.plan === 'pro' ? 'Pro' :
                                                usage.plan === 'premium' ? 'Premium' : usage.plan}
                                </h3>
                                <p className="text-xs sm:text-sm text-dark-500">
                                    {locale === 'vi' ? 'Gói đang sử dụng' : 'Current plan'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Usage cards */}
                    <div className="grid gap-3 sm:gap-6 grid-cols-1 sm:grid-cols-2">
                        <UsageCard
                            icon={MessageSquare}
                            title={locale === 'vi' ? 'Lượt chat' : 'Chat Requests'}
                            used={usage.chatRequests?.used || 0}
                            limit={usage.chatRequests?.limit || 0}
                            percentage={usage.chatRequests?.percentage || 0}
                            color="green"
                            isUnlimited={usage.chatRequests?.isUnlimited}
                        />
                        <UsageCard
                            icon={ImageIcon}
                            title={locale === 'vi' ? 'Hình ảnh' : 'Images'}
                            used={usage.images.used}
                            limit={usage.images.limit}
                            percentage={usage.images.percentage}
                            color="purple"
                        />
                    </div>
                    {usage.resetDate && (
                        <div className="flex items-center gap-2 sm:gap-3 rounded-lg bg-blue-50 p-3 sm:p-4">
                            <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 flex-shrink-0" />
                            <p className="text-xs sm:text-sm text-blue-700">
                                {locale === 'vi'
                                    ? `Quota sẽ được reset vào ${formatDate(usage.resetDate)}`
                                    : `Usage resets on ${formatDate(usage.resetDate)}`}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'usage' && !usage && (
                <div className="rounded-xl border border-dark-200 bg-white p-8 sm:p-12 text-center">
                    <BarChart3 className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-dark-300" />
                    <p className="mt-3 sm:mt-4 text-sm sm:text-base text-dark-600">
                        {locale === 'vi' ? 'Không có dữ liệu sử dụng' : 'No usage data available'}
                    </p>
                </div>
            )}

            {/* Invoices Tab */}
            {activeTab === 'invoices' && (
                <div className="rounded-xl border border-dark-200 bg-white overflow-hidden">
                    {invoices.length > 0 ? (
                        <>
                            {/* Desktop Table */}
                            <table className="hidden sm:table w-full">
                                <thead className="bg-dark-50">
                                    <tr>
                                        <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-dark-500 uppercase">{locale === 'vi' ? 'Hóa đơn' : 'Invoice'}</th>
                                        <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-dark-500 uppercase">{locale === 'vi' ? 'Ngày' : 'Date'}</th>
                                        <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-dark-500 uppercase">{locale === 'vi' ? 'Số tiền' : 'Amount'}</th>
                                        <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-dark-500 uppercase">{locale === 'vi' ? 'Trạng thái' : 'Status'}</th>
                                        <th className="px-4 sm:px-6 py-3 text-right text-xs font-medium text-dark-500 uppercase"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-dark-100">
                                    {invoices.map((invoice) => (
                                        <tr key={invoice.id} className="hover:bg-dark-50">
                                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-dark-900">
                                                    {invoice.number || invoice.id.slice(-8).toUpperCase()}
                                                </div>
                                                <div className="text-sm text-dark-500 truncate max-w-[200px]">{invoice.description}</div>
                                            </td>
                                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-dark-600">
                                                {formatDate(invoice.createdAt)}
                                            </td>
                                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-dark-900">
                                                {formatCurrency(invoice.amount)} {invoice.currency}
                                            </td>
                                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                                                {getStatusBadge(invoice.status)}
                                            </td>
                                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-right">
                                                {invoice.invoicePdf && (
                                                    <a href={invoice.invoicePdf} target="_blank" rel="noopener noreferrer" className="text-brand-500 hover:text-brand-600">
                                                        <Download className="h-4 w-4" />
                                                    </a>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {/* Mobile Card Layout */}
                            <div className="sm:hidden divide-y divide-dark-100">
                                {invoices.map((invoice) => (
                                    <div key={invoice.id} className="p-4 space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-dark-900">
                                                    {invoice.number || invoice.id.slice(-8).toUpperCase()}
                                                </div>
                                                <div className="text-xs text-dark-500 truncate">{invoice.description}</div>
                                            </div>
                                            {getStatusBadge(invoice.status)}
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="text-xs text-dark-500">
                                                {formatDate(invoice.createdAt)}
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm font-semibold text-dark-900">
                                                    {formatCurrency(invoice.amount)} {invoice.currency}
                                                </span>
                                                {invoice.invoicePdf && (
                                                    <a href={invoice.invoicePdf} target="_blank" rel="noopener noreferrer" className="p-1.5 text-brand-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg">
                                                        <Download className="h-4 w-4" />
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="p-8 sm:p-12 text-center">
                            <Receipt className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-dark-300" />
                            <p className="mt-3 sm:mt-4 text-sm sm:text-base text-dark-600">{locale === 'vi' ? 'Chưa có hóa đơn nào' : 'No invoices yet'}</p>
                        </div>
                    )}
                </div>
            )}

            {/* FAQ */}
            <div className="rounded-xl border border-dark-200 bg-white p-4 sm:p-6">
                <h2 className="text-base sm:text-lg font-semibold text-dark-900">
                    {locale === 'vi' ? 'Câu hỏi thường gặp' : 'FAQ'}
                </h2>
                <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
                    <FAQItem
                        question={locale === 'vi' ? 'Tôi có thể hủy gói bất cứ lúc nào không?' : 'Can I cancel anytime?'}
                        answer={locale === 'vi'
                            ? 'Có, bạn có thể hủy gói bất cứ lúc nào. Gói của bạn sẽ vẫn hoạt động cho đến hết chu kỳ thanh toán hiện tại.'
                            : 'Yes, you can cancel anytime. Your subscription will remain active until the end of the billing period.'}
                    />
                    <FAQItem
                        question={locale === 'vi' ? 'Quota sẽ được reset khi nào?' : 'When does usage reset?'}
                        answer={locale === 'vi'
                            ? 'Quota (tokens, images, videos) sẽ được reset vào ngày đầu tiên của mỗi chu kỳ thanh toán.'
                            : 'Usage resets at the start of each billing cycle.'}
                    />
                    <FAQItem
                        question={locale === 'vi' ? 'Tôi có thể nâng cấp/hạ cấp gói không?' : 'Can I upgrade/downgrade?'}
                        answer={locale === 'vi'
                            ? 'Có, bạn có thể thay đổi gói bất cứ lúc nào. Khoản thanh toán sẽ được tính theo tỷ lệ.'
                            : 'Yes, you can change plans anytime. Payment will be prorated accordingly.'}
                    />
                </div>
            </div>
        </div>
    );
}

function PlanFeature({ text, included = true }: { text: string; included?: boolean }) {
    return (
        <li className="flex items-start gap-1.5 sm:gap-2">
            <Check className={cn('h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0 mt-0.5', included ? 'text-green-500' : 'text-gray-400')} />
            <span className={cn('text-xs sm:text-sm leading-tight', included ? 'text-dark-600' : 'text-dark-400')}>{text}</span>
        </li>
    );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
    return (
        <div>
            <h4 className="text-sm sm:text-base font-medium text-dark-900">{question}</h4>
            <p className="mt-1 text-xs sm:text-sm text-dark-600 leading-relaxed">{answer}</p>
        </div>
    );
}

function UsageCard({ icon: Icon, title, used, limit, percentage, color, isUnlimited }: {
    icon: any; title: string; used: number; limit: number; percentage: number;
    color: 'blue' | 'purple' | 'orange' | 'green';
    isUnlimited?: boolean;
}) {
    const colors = {
        blue: { bg: 'bg-blue-100', icon: 'text-blue-600', bar: 'bg-blue-500' },
        purple: { bg: 'bg-purple-100', icon: 'text-purple-600', bar: 'bg-purple-500' },
        orange: { bg: 'bg-orange-100', icon: 'text-orange-600', bar: 'bg-orange-500' },
        green: { bg: 'bg-green-100', icon: 'text-green-600', bar: 'bg-green-500' },
    };
    const c = colors[color];

    return (
        <div className="rounded-xl border border-dark-200 bg-white p-4 sm:p-6">
            <div className="flex items-center gap-2.5 sm:gap-3">
                <div className={cn('flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg flex-shrink-0', c.bg)}>
                    <Icon className={cn('h-4 w-4 sm:h-5 sm:w-5', c.icon)} />
                </div>
                <div className="min-w-0">
                    <h4 className="text-sm sm:text-base font-medium text-dark-900">{title}</h4>
                    <p className="text-xs sm:text-sm text-dark-500">
                        {isUnlimited ? `${used.toLocaleString()} / ∞` : `${used.toLocaleString()} / ${limit.toLocaleString()}`}
                    </p>
                </div>
            </div>
            <div className="mt-3 sm:mt-4">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-dark-600">{isUnlimited ? 'Unlimited' : `${percentage}%`}</span>
                    <span className="text-dark-400">{isUnlimited ? 'Không giới hạn' : `${(limit - used).toLocaleString()} left`}</span>
                </div>
                <div className="mt-1.5 sm:mt-2 h-1.5 sm:h-2 w-full rounded-full bg-dark-100">
                    <div className={cn('h-1.5 sm:h-2 rounded-full transition-all', c.bar)} style={{ width: isUnlimited ? '10%' : `${Math.min(percentage, 100)}%` }} />
                </div>
            </div>
        </div>
    );
}
