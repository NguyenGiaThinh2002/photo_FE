'use client';

import { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
    Box,
    Card,
    CardContent,
    Typography,
    LinearProgress,
    Skeleton,
    Alert,
    Paper,
} from '@mui/material';
import {
    People as PeopleIcon,
    AttachMoney as AttachMoneyIcon,
    TrendingUp as TrendingUpIcon,
    TrendingDown as TrendingDownIcon,
    Bolt as BoltIcon,
    Image as ImageIcon,
} from '@mui/icons-material';
import { adminService, DashboardStats } from '@/services/admin.service';

const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
};

const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0
    }).format(amount);
};

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: number;
    trendLabel?: string;
    color: string;
    loading?: boolean;
}

const StatCard = ({ title, value, icon, trend, trendLabel, color, loading }: StatCardProps) => (
    <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb', height: '100%' }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" color="text.secondary" mb={1} noWrap>{title}</Typography>
                    {loading ? (
                        <Skeleton width={80} height={40} />
                    ) : (
                        <Typography variant="h4" fontWeight={700} sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2rem' } }}>{value}</Typography>
                    )}
                    {trend !== undefined && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1, flexWrap: 'wrap' }}>
                            {trend >= 0 ? (
                                <TrendingUpIcon sx={{ fontSize: 16, color: '#22c55e' }} />
                            ) : (
                                <TrendingDownIcon sx={{ fontSize: 16, color: '#ef4444' }} />
                            )}
                            <Typography variant="caption" sx={{ color: trend >= 0 ? '#22c55e' : '#ef4444', fontWeight: 500 }}>
                                {trend >= 0 ? '+' : ''}{trend}%
                            </Typography>
                            {trendLabel && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'inline' } }}>{trendLabel}</Typography>
                            )}
                        </Box>
                    )}
                </Box>
                <Box sx={{ p: { xs: 1, sm: 1.5 }, borderRadius: 2, bgcolor: `${color}15`, flexShrink: 0, ml: 1 }}>
                    {icon}
                </Box>
            </Box>
        </CardContent>
    </Card>
);

interface UsageStatItemProps {
    label: string;
    value: number;
    max: number;
    color: string;
}

const UsageStatItem = ({ label, value, max, color }: UsageStatItemProps) => (
    <Box sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="body2" color="text.secondary">{label}</Typography>
            <Typography variant="body2" fontWeight={600}>{formatNumber(value)} / {formatNumber(max)}</Typography>
        </Box>
        <LinearProgress
            variant="determinate"
            value={Math.min((value / max) * 100, 100)}
            sx={{
                height: 8,
                borderRadius: 4,
                bgcolor: '#f3f4f6',
                '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 4 }
            }}
        />
    </Box>
);

export default function AdminDashboard() {
    const t = useTranslations('admin.dashboard');
    const locale = useLocale();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    // Debug log locale
    useEffect(() => {
        console.log('[AdminDashboard] Current locale:', locale);
        console.log('[AdminDashboard] t(title):', t('title'));
    }, [locale, t]);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            setLoading(true);
            const data = await adminService.getDashboardStats();
            setStats(data);
        } catch (error) {
            console.error('Error loading dashboard stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Box>
                <Typography variant="h4" fontWeight={700} mb={1}>{t('title')}</Typography>
                <Typography variant="body2" color="text.secondary" mb={4}>{t('description')}</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                    {[1, 2, 3, 4].map((i) => (
                        <Box key={i} sx={{ flex: '1 1 250px', minWidth: 250 }}>
                            <Skeleton variant="rounded" height={140} sx={{ borderRadius: 3 }} />
                        </Box>
                    ))}
                </Box>
            </Box>
        );
    }

    if (!stats) {
        return <Alert severity="error">{t('cannotLoadData')}</Alert>;
    }

    return (
        <Box>
            <Typography variant="h4" fontWeight={700} mb={1} sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.125rem' } }}>{t('title')}</Typography>
            <Typography variant="body2" color="text.secondary" mb={{ xs: 2, sm: 3, md: 4 }}>{t('description')}</Typography>

            {/* Stats Grid */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, 1fr)',
                    lg: 'repeat(4, 1fr)'
                },
                gap: { xs: 2, sm: 2.5, md: 3 },
                mb: { xs: 3, md: 4 }
            }}>
                <Box>
                    <StatCard
                        title={t('totalUsers')}
                        value={formatNumber(stats.users.total)}
                        icon={<PeopleIcon sx={{ color: '#3b82f6', fontSize: { xs: 24, sm: 28 } }} />}
                        trend={stats.users.growthRate}
                        trendLabel={t('fromLastMonth')}
                        color="#3b82f6"
                    />
                </Box>
                <Box>
                    <StatCard
                        title={t('revenue')}
                        value={formatCurrency(stats.revenue.total)}
                        icon={<AttachMoneyIcon sx={{ color: '#22c55e', fontSize: { xs: 24, sm: 28 } }} />}
                        color="#22c55e"
                    />
                </Box>
                <Box>
                    <StatCard
                        title={t('subscriptions')}
                        value={formatNumber(stats.revenue.activeSubscriptions)}
                        icon={<BoltIcon sx={{ color: '#f59e0b', fontSize: { xs: 24, sm: 28 } }} />}
                        color="#f59e0b"
                    />
                </Box>
                <Box>
                    <StatCard
                        title={t('imagesGenerated')}
                        value={formatNumber(stats.usage.totalImages)}
                        icon={<ImageIcon sx={{ color: '#8b5cf6', fontSize: { xs: 24, sm: 28 } }} />}
                        color="#8b5cf6"
                    />
                </Box>
            </Box>

            {/* Usage & Activity */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, 1fr)' },
                gap: { xs: 2, sm: 3 }
            }}>
                {/* Usage Stats */}
                <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb', height: '100%' }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        <Typography variant="h6" fontWeight={600} mb={3} sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>{t('systemUsage')}</Typography>
                        <UsageStatItem
                            label={t('apiCalls')}
                            value={stats.usage.totalApiCalls}
                            max={100000}
                            color="#3b82f6"
                        />
                        <UsageStatItem
                            label={t('activeUsers')}
                            value={stats.users.active}
                            max={stats.users.total}
                            color="#f59e0b"
                        />
                    </CardContent>
                </Card>

                {/* Quick Stats */}
                <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb', height: '100%' }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        <Typography variant="h6" fontWeight={600} mb={3} sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>{t('quickStats')}</Typography>
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                            gap: 2
                        }}>
                            <Paper sx={{ p: 2, bgcolor: '#f0fdf4', borderRadius: 2, textAlign: 'center' }}>
                                <Typography variant="h5" fontWeight={700} color="#22c55e" sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>{stats.users.newThisMonth}</Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('newUsersThisMonth')}</Typography>
                            </Paper>
                            <Paper sx={{ p: 2, bgcolor: '#eff6ff', borderRadius: 2, textAlign: 'center' }}>
                                <Typography variant="h5" fontWeight={700} color="#3b82f6" sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>{stats.users.active}</Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('activeUsers')}</Typography>
                            </Paper>
                            <Paper sx={{ p: 2, bgcolor: '#f5f3ff', borderRadius: 2, textAlign: 'center' }}>
                                <Typography variant="h5" fontWeight={700} color="#8b5cf6" sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' }, wordBreak: 'break-word' }}>{formatCurrency(stats.revenue.thisMonth)}</Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('revenueThisMonth')}</Typography>
                            </Paper>
                        </Box>
                    </CardContent>
                </Card>
            </Box>

            {/* User Distribution */}
            <Box sx={{ mt: { xs: 3, md: 4 } }}>
                <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb' }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        <Typography variant="h6" fontWeight={600} mb={3} sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>{t('usersByPlan')}</Typography>
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: 'repeat(2, 1fr)',
                                sm: 'repeat(3, 1fr)',
                                md: 'repeat(auto-fit, minmax(120px, 1fr))'
                            },
                            gap: 2
                        }}>
                            {Object.entries(stats.users.byPlan).map(([plan, count]) => (
                                <Paper key={plan} sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2, textAlign: 'center' }}>
                                    <Typography variant="h5" fontWeight={700} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>{count}</Typography>
                                    <Typography variant="body2" color="text.secondary" textTransform="capitalize" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{plan}</Typography>
                                </Paper>
                            ))}
                        </Box>
                    </CardContent>
                </Card>
            </Box>
        </Box>
    );
}
