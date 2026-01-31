'use client';

import { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
    Box,
    Card,
    CardContent,
    Typography,
    ToggleButton,
    ToggleButtonGroup,
    CircularProgress,
    Paper,
    Avatar,
    LinearProgress,
    Alert,
    Chip,
} from '@mui/material';
import {
    BarChart as BarChartIcon,
    TrendingUp as TrendingUpIcon,
    People as PeopleIcon,
    Image as ImageIcon,
    Speed as SpeedIcon,
    CalendarMonth as CalendarIcon,
    AttachMoney as MoneyIcon,
    CreditCard as CreditCardIcon,
    Inventory as PackageIcon,
} from '@mui/icons-material';
import { adminService, UsageAnalytics, RevenueStats } from '@/services/admin.service';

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

const StatCard = ({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) => (
    <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb', height: '100%' }}>
        <CardContent sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, p: { xs: 1.5, sm: 2.5 } }}>
            <Box sx={{ p: { xs: 1, sm: 1.5 }, borderRadius: 2, bgcolor: `${color}15`, flexShrink: 0 }}>
                <Icon sx={{ color, fontSize: { xs: 20, sm: 28 } }} />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" color="text.secondary" noWrap sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem', md: '0.875rem' } }}>{label}</Typography>
                <Typography variant="h5" fontWeight={700} sx={{ fontSize: { xs: '0.9rem', sm: '1.1rem', md: '1.5rem' }, wordBreak: 'break-word' }}>{value}</Typography>
            </Box>
        </CardContent>
    </Card>
);

export default function AnalyticsPage() {
    const t = useTranslations('admin.analytics');
    const locale = useLocale();
    const dateLocale = locale === 'vi' ? 'vi-VN' : 'en-US';
    const [analytics, setAnalytics] = useState<UsageAnalytics | null>(null);
    const [revenueStats, setRevenueStats] = useState<RevenueStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');

    useEffect(() => {
        loadAnalytics();
    }, [period]);

    const loadAnalytics = async () => {
        try {
            setLoading(true);
            const [analyticsData, revenueData] = await Promise.all([
                adminService.getUsageAnalytics(period),
                adminService.getRevenueStats(period)
            ]);
            setAnalytics(analyticsData);
            setRevenueStats(revenueData);
        } catch (error) {
            console.error('Error loading analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!analytics) {
        return <Alert severity="error">{t('cannotLoadData')}</Alert>;
    }

    return (
        <Box>
            {/* Header */}
            <Box sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', sm: 'center' },
                mb: 3,
                gap: 2
            }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.125rem' } }}>{t('title')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>{t('description')}</Typography>
                </Box>
                <ToggleButtonGroup
                    value={period}
                    exclusive
                    onChange={(_, v) => v && setPeriod(v)}
                    size="small"
                    sx={{ bgcolor: 'white', alignSelf: { xs: 'stretch', sm: 'center' } }}
                >
                    <ToggleButton value="7d" sx={{ flex: { xs: 1, sm: 'none' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('days7')}</ToggleButton>
                    <ToggleButton value="30d" sx={{ flex: { xs: 1, sm: 'none' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('days30')}</ToggleButton>
                    <ToggleButton value="90d" sx={{ flex: { xs: 1, sm: 'none' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('days90')}</ToggleButton>
                </ToggleButtonGroup>
            </Box>

            {/* Summary Stats */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: {
                    xs: 'repeat(2, 1fr)',
                    sm: 'repeat(3, 1fr)',
                    lg: 'repeat(6, 1fr)'
                },
                gap: { xs: 1.5, sm: 2 },
                mb: 3
            }}>
                <StatCard icon={ImageIcon} label={t('totalImages')} value={formatNumber(analytics.summary.totalImages)} color="#22c55e" />
                <StatCard icon={SpeedIcon} label={t('totalUsage')} value={formatNumber(analytics.summary.totalApiCalls)} color="#8b5cf6" />
                <StatCard icon={PeopleIcon} label={t('usersPerDay')} value={analytics.summary.avgDailyUsers} color="#f59e0b" />
                <StatCard icon={MoneyIcon} label={t('totalRevenue')} value={formatCurrency(revenueStats?.summary.totalRevenue || 0)} color="#10b981" />
                <StatCard icon={CreditCardIcon} label={t('revenueThisMonth')} value={formatCurrency(revenueStats?.summary.thisMonthRevenue || 0)} color="#3b82f6" />
                <StatCard icon={PackageIcon} label={t('activePlansLabel')} value={revenueStats?.summary.activeSubscriptions || 0} color="#f97316" />
            </Box>

            {/* Revenue by Plan */}
            {revenueStats && revenueStats.revenueByPlan.length > 0 && (
                <Card sx={{ mb: 3, borderRadius: 3 }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                            <MoneyIcon sx={{ color: '#10b981', fontSize: { xs: 20, sm: 24 } }} />
                            <Typography variant="h6" fontWeight={600} sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>{t('revenueByPlan')}</Typography>
                        </Box>
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(auto-fit, minmax(220px, 1fr))' },
                            gap: 2
                        }}>
                            {revenueStats.revenueByPlan.map((plan) => (
                                <Paper key={plan.plan} sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                                        <Typography fontWeight={600} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>{plan.planName}</Typography>
                                        <Chip label={`${plan.activeCount} active`} size="small" color="primary" variant="outlined" sx={{ fontSize: '0.7rem' }} />
                                    </Box>
                                    <Typography variant="h5" fontWeight={700} color="success.main" sx={{ fontSize: { xs: '1.1rem', sm: '1.5rem' } }}>{formatCurrency(plan.totalRevenue)}</Typography>
                                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' } }}>
                                        {plan.count} {t('subscribers')} × {formatCurrency(plan.pricePerMonth)}/{t('month')}
                                    </Typography>
                                </Paper>
                            ))}
                        </Box>
                    </CardContent>
                </Card>
            )}

            {/* Charts */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, 1fr)' },
                gap: { xs: 2, sm: 3 },
                mb: 3
            }}>
                {/* Usage by Day */}
                <Card sx={{ borderRadius: 3, height: '100%' }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                            <BarChartIcon sx={{ color: '#6366f1', fontSize: { xs: 20, sm: 24 } }} />
                            <Typography variant="h6" fontWeight={600} sx={{ fontSize: { xs: '0.9rem', sm: '1.25rem' } }}>{t('imagesGeneratedByDay')}</Typography>
                        </Box>
                        <Box sx={{ maxHeight: 320, overflow: 'auto' }}>
                            {analytics.usageByDay.length === 0 ? (
                                <Typography color="text.secondary" textAlign="center" py={8}>{t('noDataMessage')}</Typography>
                            ) : (
                                analytics.usageByDay.slice(-14).map((day, index) => {
                                    const maxImages = Math.max(...analytics.usageByDay.map(d => d.images));
                                    const percent = maxImages > 0 ? (day.images / maxImages) * 100 : 0;
                                    return (
                                        <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.5 }}>
                                            <Typography variant="caption" sx={{ width: 60, color: 'text.secondary' }}>
                                                {new Date(day.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                                            </Typography>
                                            <Box sx={{ flex: 1 }}>
                                                <LinearProgress
                                                    variant="determinate"
                                                    value={percent}
                                                    sx={{
                                                        height: 24,
                                                        borderRadius: 2,
                                                        bgcolor: '#f3f4f6',
                                                        '& .MuiLinearProgress-bar': { bgcolor: '#22c55e', borderRadius: 2 }
                                                    }}
                                                />
                                            </Box>
                                            <Typography variant="body2" fontWeight={600} sx={{ width: 50, textAlign: 'right', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                                                {formatNumber(day.images)}
                                            </Typography>
                                        </Box>
                                    );
                                })
                            )}
                        </Box>
                    </CardContent>
                </Card>

                {/* Top Users */}
                <Card sx={{ borderRadius: 3, height: '100%' }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                            <TrendingUpIcon sx={{ color: '#22c55e', fontSize: { xs: 20, sm: 24 } }} />
                            <Typography variant="h6" fontWeight={600} sx={{ fontSize: { xs: '0.9rem', sm: '1.25rem' } }}>{t('topUsersByImages')}</Typography>
                        </Box>
                        {analytics.topUsers.length === 0 ? (
                            <Typography color="text.secondary" textAlign="center" py={8}>{t('noDataMessage')}</Typography>
                        ) : (
                            analytics.topUsers.map((user, index) => (
                                <Paper key={user.userId} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: { xs: 1.5, sm: 2 }, mb: 1.5, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, minWidth: 0, flex: 1 }}>
                                        <Avatar
                                            sx={{
                                                width: { xs: 28, sm: 32 }, height: { xs: 28, sm: 32 }, fontSize: { xs: 12, sm: 14 }, fontWeight: 700,
                                                bgcolor: index === 0 ? '#f59e0b' : index === 1 ? '#9ca3af' : index === 2 ? '#b45309' : '#d1d5db',
                                                color: 'white', flexShrink: 0
                                            }}
                                        >
                                            {index + 1}
                                        </Avatar>
                                        <Box sx={{ minWidth: 0, flex: 1 }}>
                                            <Typography variant="body2" fontWeight={500} noWrap sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{user.email}</Typography>
                                            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', fontSize: { xs: '0.65rem', sm: '0.75rem' } }}>
                                                {user.profile?.firstName} {user.profile?.lastName}
                                            </Typography>
                                        </Box>
                                    </Box>
                                    <Box sx={{ textAlign: 'right', flexShrink: 0, ml: 1 }}>
                                        <Typography fontWeight={700} color="success.main" sx={{ fontSize: { xs: '0.85rem', sm: '1rem' } }}>{formatNumber(user.totalImages || 0)}</Typography>
                                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.6rem', sm: '0.75rem' } }}>{t('images')}</Typography>
                                    </Box>
                                </Paper>
                            ))
                        )}
                    </CardContent>
                </Card>
            </Box>

            {/* Daily Active Users */}
            <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                        <CalendarIcon sx={{ color: '#8b5cf6', fontSize: { xs: 20, sm: 24 } }} />
                        <Typography variant="h6" fontWeight={600} sx={{ fontSize: { xs: '0.9rem', sm: '1.25rem' } }}>{t('activeUsersByDay')}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: { xs: 0.25, sm: 0.5 }, height: { xs: 120, sm: 160 } }}>
                        {analytics.usageByDay.length === 0 ? (
                            <Typography color="text.secondary" width="100%" textAlign="center">{t('noDataMessage')}</Typography>
                        ) : (
                            analytics.usageByDay.slice(-30).map((day, index) => {
                                const maxUsers = Math.max(...analytics.usageByDay.map(d => d.activeUsers));
                                const height = maxUsers > 0 ? (day.activeUsers / maxUsers) * 100 : 0;
                                return (
                                    <Box
                                        key={index}
                                        sx={{
                                            flex: 1,
                                            height: `${Math.max(height, 5)}%`,
                                            bgcolor: '#8b5cf6',
                                            borderRadius: '4px 4px 0 0',
                                            cursor: 'pointer',
                                            transition: 'background-color 0.2s',
                                            '&:hover': { bgcolor: '#7c3aed' }
                                        }}
                                        title={`${new Date(day.date).toLocaleDateString(dateLocale)}: ${day.activeUsers} users`}
                                    />
                                );
                            })
                        )}
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.6rem', sm: '0.75rem' } }}>{t('last30Days') || '30 ngày gần nhất'}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.6rem', sm: '0.75rem' } }}>{t('today') || 'Hôm nay'}</Typography>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    );
}
