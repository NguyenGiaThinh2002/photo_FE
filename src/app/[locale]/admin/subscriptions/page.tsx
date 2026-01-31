'use client';

import { useEffect, useState, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    CircularProgress,
    Pagination,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Alert,
} from '@mui/material';
import {
    Refresh as RefreshIcon,
    CreditCard as CreditCardIcon,
    People as PeopleIcon,
    AttachMoney as MoneyIcon,
    TrendingUp as TrendingUpIcon,
    CheckCircle as CheckIcon,
    Cancel as CancelIcon,
    Schedule as ScheduleIcon,
    Error as ErrorIcon,
} from '@mui/icons-material';
import { adminService, Subscription } from '@/services/admin.service';
import toast from 'react-hot-toast';

const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0
    }).format(amount);
};

const StatCard = ({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) => (
    <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb', height: '100%' }}>
        <CardContent sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, p: { xs: 2, sm: 2.5 } }}>
            <Box sx={{ p: { xs: 1, sm: 1.5 }, borderRadius: 2, bgcolor: `${color}15`, flexShrink: 0 }}>
                <Icon sx={{ color, fontSize: { xs: 22, sm: 28 } }} />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" color="text.secondary" noWrap sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{label}</Typography>
                <Typography variant="h5" fontWeight={700} sx={{ fontSize: { xs: '1rem', sm: '1.25rem', md: '1.5rem' }, wordBreak: 'break-word' }}>{value}</Typography>
            </Box>
        </CardContent>
    </Card>
);

export default function SubscriptionsPage() {
    const t = useTranslations('admin.subscriptions');
    const locale = useLocale();
    const dateLocale = locale === 'vi' ? 'vi-VN' : 'en-US';
    const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [statusFilter, setStatusFilter] = useState('all');
    const [planFilter, setPlanFilter] = useState('all');
    const [stats, setStats] = useState({ totalRevenue: 0, activeCount: 0, totalCount: 0, monthlyRevenue: 0 });

    // Status config with translations
    const statusConfig: Record<string, { icon: any; label: string; color: 'success' | 'error' | 'warning' | 'default' }> = {
        active: {
            icon: CheckIcon,
            label: t('active'),
            color: 'success'
        },
        cancelled: {
            icon: CancelIcon,
            label: t('cancelled'),
            color: 'error'
        },
        expired: {
            icon: ErrorIcon,
            label: t('expired'),
            color: 'warning'
        },
        pending: {
            icon: ScheduleIcon,
            label: t('pending') || 'Pending',
            color: 'default'
        }
    };

    const loadSubscriptions = useCallback(async () => {
        try {
            setLoading(true);
            const result = await adminService.getSubscriptions({
                page,
                limit: 10,
                status: statusFilter !== 'all' ? statusFilter : undefined,
                plan: planFilter !== 'all' ? planFilter : undefined
            });
            setSubscriptions(result.subscriptions);
            setTotalPages(result.pagination.totalPages);
            setTotal(result.pagination.total);

            // Calculate stats
            const active = result.subscriptions.filter(s => s.status === 'active').length;
            const revenue = result.subscriptions.reduce((sum, s) => sum + (s.price || 0), 0);
            setStats({
                totalRevenue: revenue,
                activeCount: active,
                totalCount: result.pagination.total,
                monthlyRevenue: revenue
            });
        } catch (error) {
            console.error('Error loading subscriptions:', error);
            toast.error('Không thể tải danh sách đăng ký');
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter, planFilter]);

    useEffect(() => {
        loadSubscriptions();
    }, [loadSubscriptions]);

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
                <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={loadSubscriptions}
                    disabled={loading}
                    sx={{ borderRadius: 2, textTransform: 'none' }}
                >
                    {t('refresh')}
                </Button>
            </Box>

            {/* Stats */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                gap: { xs: 1.5, sm: 2 },
                mb: 3
            }}>
                <StatCard icon={CreditCardIcon} label={t('totalSubscriptions')} value={stats.totalCount} color="#3b82f6" />
                <StatCard icon={PeopleIcon} label={t('activeSubscriptions')} value={stats.activeCount} color="#22c55e" />
                <StatCard icon={MoneyIcon} label={t('totalRevenue')} value={formatCurrency(stats.totalRevenue)} color="#f59e0b" />
                <StatCard icon={TrendingUpIcon} label={t('monthlyRevenue')} value={formatCurrency(stats.monthlyRevenue)} color="#8b5cf6" />
            </Box>

            {/* Filters */}
            <Box sx={{
                display: 'flex',
                gap: 2,
                mb: 3,
                flexWrap: 'wrap',
                '& .MuiFormControl-root': {
                    flex: { xs: '1 1 100%', sm: '0 0 auto' }
                }
            }}>
                <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 150 } }}>
                    <InputLabel>{t('filterByStatus')}</InputLabel>
                    <Select value={statusFilter} label={t('filterByStatus')} onChange={(e) => setStatusFilter(e.target.value)}>
                        <MenuItem value="all">{t('allStatus')}</MenuItem>
                        <MenuItem value="active">{t('active')}</MenuItem>
                        <MenuItem value="cancelled">{t('cancelled')}</MenuItem>
                        <MenuItem value="expired">{t('expired')}</MenuItem>
                    </Select>
                </FormControl>
                <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 150 } }}>
                    <InputLabel>{t('filterByPlan')}</InputLabel>
                    <Select value={planFilter} label={t('filterByPlan')} onChange={(e) => setPlanFilter(e.target.value)}>
                        <MenuItem value="all">{t('allPlans')}</MenuItem>
                        <MenuItem value="basic">Basic</MenuItem>
                        <MenuItem value="pro">Pro</MenuItem>
                        <MenuItem value="premium">Premium</MenuItem>
                        <MenuItem value="enterprise">Enterprise</MenuItem>
                    </Select>
                </FormControl>
            </Box>

            {/* Table */}
            <Card sx={{ borderRadius: 3 }}>
                <TableContainer sx={{
                    overflowX: 'auto',
                    '&::-webkit-scrollbar': {
                        height: 8,
                    },
                    '&::-webkit-scrollbar-track': {
                        bgcolor: '#f1f1f1',
                    },
                    '&::-webkit-scrollbar-thumb': {
                        bgcolor: '#c1c1c1',
                        borderRadius: 4,
                    },
                }}>
                    <Table sx={{ minWidth: { xs: 600, md: 800 } }}>
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#f9fafb' }}>
                                <TableCell sx={{ minWidth: 150 }}><Typography fontWeight={600} sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('user')}</Typography></TableCell>
                                <TableCell sx={{ minWidth: 80 }}><Typography fontWeight={600} sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('plan')}</Typography></TableCell>
                                <TableCell sx={{ minWidth: 100 }}><Typography fontWeight={600} sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('status')}</Typography></TableCell>
                                <TableCell sx={{ minWidth: 100, display: { xs: 'none', sm: 'table-cell' } }}><Typography fontWeight={600} sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('price')}</Typography></TableCell>
                                <TableCell sx={{ minWidth: 90, display: { xs: 'none', md: 'table-cell' } }}><Typography fontWeight={600} sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('startDate')}</Typography></TableCell>
                                <TableCell sx={{ minWidth: 90, display: { xs: 'none', md: 'table-cell' } }}><Typography fontWeight={600} sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('endDate')}</Typography></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                                        <CircularProgress />
                                    </TableCell>
                                </TableRow>
                            ) : subscriptions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                                        <Alert severity="info">{t('noSubscriptions')}</Alert>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                subscriptions.map((sub) => {
                                    const config = statusConfig[sub.status] || statusConfig.pending;
                                    const StatusIcon = config.icon;
                                    return (
                                        <TableRow key={sub._id} hover>
                                            <TableCell>
                                                <Typography fontWeight={500} sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }} noWrap>{sub.userId?.email || 'N/A'}</Typography>
                                                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                                                    {sub.userId?.profile?.firstName} {sub.userId?.profile?.lastName}
                                                </Typography>
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={sub.plan || 'N/A'}
                                                    size="small"
                                                    sx={{ fontWeight: 500, bgcolor: '#dbeafe', color: '#2563eb', fontSize: '0.7rem' }}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    icon={StatusIcon ? <StatusIcon sx={{ fontSize: 14 }} /> : undefined}
                                                    label={config.label}
                                                    size="small"
                                                    color={config.color}
                                                    variant="outlined"
                                                    sx={{ fontSize: '0.7rem' }}
                                                />
                                            </TableCell>
                                            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                                                <Typography fontWeight={600} color="success.main" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                                                    {formatCurrency(sub.price || 0)}
                                                </Typography>
                                            </TableCell>
                                            <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                                                <Typography sx={{ fontSize: '0.8rem' }}>{sub.startDate ? new Date(sub.startDate).toLocaleDateString(dateLocale) : '-'}</Typography>
                                            </TableCell>
                                            <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                                                <Typography sx={{ fontSize: '0.8rem' }}>{sub.endDate ? new Date(sub.endDate).toLocaleDateString(dateLocale) : '-'}</Typography>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                {totalPages > 1 && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                        <Pagination
                            count={totalPages}
                            page={page}
                            onChange={(_, v) => setPage(v)}
                            color="primary"
                        />
                    </Box>
                )}
            </Card>
        </Box>
    );
}
