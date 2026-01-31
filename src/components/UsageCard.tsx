/**
 * UsageCard Component
 * Hiển thị thông tin usage
 */

'use client';

import { cn, percentage, formatNumber } from '@/utils/helpers';

interface UsageCardProps {
    title: string;
    used: number;
    limit: number;
    icon: React.ReactNode;
    unit?: string;
    color?: 'blue' | 'green' | 'purple' | 'orange';
}

export function UsageCard({
    title,
    used,
    limit,
    icon,
    unit = '',
    color = 'blue',
}: UsageCardProps) {
    const pct = percentage(used, limit);

    const colorClasses = {
        blue: {
            bg: 'bg-brand-50',
            text: 'text-brand-500',
            bar: 'bg-brand-500',
        },
        green: {
            bg: 'bg-green-50',
            text: 'text-green-600',
            bar: 'bg-green-500',
        },
        purple: {
            bg: 'bg-purple-50',
            text: 'text-purple-600',
            bar: 'bg-purple-500',
        },
        orange: {
            bg: 'bg-orange-50',
            text: 'text-orange-600',
            bar: 'bg-orange-500',
        },
    };

    const colors = colorClasses[color];

    return (
        <div className="rounded-xl border border-dark-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-dark-500">{title}</p>
                    <p className="mt-1 text-2xl font-bold text-dark-900">
                        {formatNumber(used)}
                        <span className="text-lg font-normal text-dark-400">
                            {' '}
                            / {formatNumber(limit)} {unit}
                        </span>
                    </p>
                </div>
                <div className={cn('rounded-lg p-2.5', colors.bg)}>
                    <div className={colors.text}>{icon}</div>
                </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                    <span className="text-dark-500">Đã sử dụng</span>
                    <span
                        className={cn(
                            'font-medium',
                            pct >= 90 ? 'text-red-600' : pct >= 70 ? 'text-orange-600' : 'text-dark-600'
                        )}
                    >
                        {pct}%
                    </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-dark-100">
                    <div
                        className={cn(
                            'h-full rounded-full transition-all duration-300',
                            pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-orange-500' : colors.bar
                        )}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                </div>
            </div>
        </div>
    );
}

/**
 * Stats Card
 */
interface StatsCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    color?: 'blue' | 'green' | 'purple' | 'orange';
}

export function StatsCard({
    title,
    value,
    icon,
    trend,
    color = 'blue',
}: StatsCardProps) {
    const colorClasses = {
        blue: 'bg-brand-50 text-brand-500',
        green: 'bg-green-50 text-green-600',
        purple: 'bg-purple-50 text-purple-600',
        orange: 'bg-orange-50 text-orange-600',
    };

    return (
        <div className="rounded-xl border border-dark-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
                <div className={cn('rounded-lg p-2.5', colorClasses[color])}>
                    {icon}
                </div>
                {trend && (
                    <span
                        className={cn(
                            'text-xs font-medium',
                            trend.isPositive ? 'text-green-600' : 'text-red-600'
                        )}
                    >
                        {trend.isPositive ? '+' : ''}
                        {trend.value}%
                    </span>
                )}
            </div>
            <p className="mt-4 text-2xl font-bold text-dark-900">{value}</p>
            <p className="mt-1 text-sm text-dark-500">{title}</p>
        </div>
    );
}

export default UsageCard;
