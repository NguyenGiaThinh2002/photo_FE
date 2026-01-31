'use client';

import { useEffect, useState, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Button,
    TextField,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
    Chip,
    IconButton,
    Switch,
    Alert,
    Tooltip,
    FormControlLabel,
    Checkbox,
    Divider,
    InputAdornment,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Refresh as RefreshIcon,
    Star as StarIcon,
    CheckCircle as CheckIcon,
    Cancel as CancelIcon,
    Inventory as PlanIcon,
    Visibility as VisibilityIcon,
    Close as CloseIcon,
} from '@mui/icons-material';
import { adminService, Plan, CreatePlanData, UpdatePlanData, PlanStats, Pagination } from '@/services/admin.service';
import toast from 'react-hot-toast';

const StatCard = ({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) => (
    <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb', height: '100%' }}>
        <CardContent sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, p: { xs: 2, sm: 2.5 } }}>
            <Box sx={{ p: { xs: 1, sm: 1.5 }, borderRadius: 2, bgcolor: `${color}15`, flexShrink: 0 }}>
                <Icon sx={{ color, fontSize: { xs: 22, sm: 28 } }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" color="text.secondary" noWrap sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{label}</Typography>
                <Typography variant="h5" fontWeight={700} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>{value}</Typography>
            </Box>
        </CardContent>
    </Card>
);

interface FeatureItem {
    text: string;
    enabled: boolean;
}

interface PlanFormData {
    slug: string;
    name: string;
    nameEn: string;
    description: string;
    descriptionEn: string;
    pricing: { monthly: number; currency: string };
    limits: {
        images: number;
        chatRequests: number;
        videos: number;
        isUnlimited: boolean;
    };
    displayFeatures: FeatureItem[];
    displayFeaturesEn: FeatureItem[];
    isActive: boolean;
    isPopular: boolean;
    durationDays: number;
    durationMonths: number; // 0, 1, 3, 6, 12
    tier: string; // free, basic, pro, premium
}

const defaultFormData: PlanFormData = {
    slug: '',
    name: '',
    nameEn: '',
    description: '',
    descriptionEn: '',
    pricing: { monthly: 0, currency: 'vnd' },
    limits: {
        images: 0,
        chatRequests: 0,
        videos: 0,
        isUnlimited: false
    },
    displayFeatures: [],
    displayFeaturesEn: [],
    isActive: true,
    isPopular: false,
    durationDays: 30,
    durationMonths: 1,
    tier: 'basic'
};

// Duration tabs
const DURATION_TABS = [
    { id: 0, label: 'Tất cả', labelEn: 'All' },
    { id: 1, label: 'Gói 1 Tháng', labelEn: '1 Month' },
    { id: 3, label: 'Gói 3 Tháng', labelEn: '3 Months' },
    { id: 6, label: 'Gói 6 Tháng', labelEn: '6 Months' },
    { id: 12, label: 'Gói Hàng Năm', labelEn: 'Yearly' },
];

export default function PlansPage() {
    const t = useTranslations('admin.plans');
    const locale = useLocale();
    const [plans, setPlans] = useState<Plan[]>([]);
    const [stats, setStats] = useState<PlanStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteDialog, setDeleteDialog] = useState<Plan | null>(null);
    const [detailDialog, setDetailDialog] = useState<Plan | null>(null);
    const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState<PlanFormData>(defaultFormData);
    const [selectedDuration, setSelectedDuration] = useState(0);

    // Filter plans by duration
    const filteredPlans = plans.filter(plan => {
        if (selectedDuration === 0) return true; // Show all
        return (plan as any).durationMonths === selectedDuration;
    });

    const loadPlans = useCallback(async () => {
        try {
            setLoading(true);
            const [plansData, statsData] = await Promise.all([
                adminService.getPlans(),
                adminService.getPlanStats()
            ]);
            setPlans(plansData.plans);
            setStats(statsData);
        } catch (error) {
            console.error('Error loading plans:', error);
            toast.error(t('loadError'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPlans();
    }, [loadPlans]);

    const handleOpenDialog = (plan?: Plan) => {
        if (plan) {
            setEditingPlan(plan);
            // Parse displayFeatures from plan
            const features: FeatureItem[] = (plan as any).displayFeatures?.map((f: any) =>
                typeof f === 'string' ? { text: f, enabled: true } : { text: f.text, enabled: f.included !== false }
            ) || [];

            // Parse displayFeaturesEn from plan
            const featuresEn: FeatureItem[] = (plan as any).displayFeaturesEn?.map((f: any) =>
                typeof f === 'string' ? { text: f, enabled: true } : { text: f.text, enabled: f.included !== false }
            ) || [];

            setFormData({
                slug: plan.slug,
                name: plan.name,
                nameEn: (plan as any).nameEn || '',
                description: plan.description || '',
                descriptionEn: (plan as any).descriptionEn || '',
                pricing: plan.pricing || { monthly: 0, currency: 'vnd' },
                limits: {
                    images: plan.limits?.images || 10,
                    chatRequests: plan.limits?.chatRequests || 50,
                    videos: plan.limits?.videos || 0,
                    isUnlimited: plan.limits?.isUnlimited || false
                },
                displayFeatures: features,
                displayFeaturesEn: featuresEn,
                isActive: plan.isActive,
                isPopular: plan.isPopular,
                durationDays: plan.durationDays || 30,
                durationMonths: (plan as any).durationMonths || 1,
                tier: (plan as any).tier || 'basic'
            });
        } else {
            setEditingPlan(null);
            setFormData(defaultFormData);
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingPlan(null);
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const limitsWithDefaults = {
                images: formData.limits.images || 0,
                chatRequests: formData.limits.chatRequests || 0,
                videos: formData.limits.videos || 0,
                generativeFills: formData.limits.images || 0,
                tokens: 0,
                isUnlimited: formData.limits.isUnlimited || false
            };

            // Features based on tier
            const tierFeatures = {
                free: { support: 'community' as const, apiAccess: false, premiumModels: false, hdDownload: false, noWatermark: false, priorityQueue: false },
                basic: { support: 'email' as const, apiAccess: false, premiumModels: false, hdDownload: true, noWatermark: true, priorityQueue: false },
                pro: { support: 'priority' as const, apiAccess: true, premiumModels: true, hdDownload: true, noWatermark: true, priorityQueue: true },
                premium: { support: 'dedicated' as const, apiAccess: true, premiumModels: true, hdDownload: true, noWatermark: true, priorityQueue: true }
            };
            const planFeatures = tierFeatures[formData.tier as keyof typeof tierFeatures] || tierFeatures.basic;

            // Convert displayFeatures to array format for API (Tiếng Việt)
            const displayFeaturesForApi = formData.displayFeatures.map(f => ({
                text: f.text,
                included: f.enabled
            }));

            // Convert displayFeaturesEn to array format for API (Tiếng Anh)
            const displayFeaturesEnForApi = formData.displayFeaturesEn.map(f => ({
                text: f.text,
                included: f.enabled
            }));

            if (editingPlan) {
                const updateData: UpdatePlanData = {
                    name: formData.name,
                    nameEn: formData.nameEn,
                    description: formData.description,
                    descriptionEn: formData.descriptionEn,
                    pricing: formData.pricing,
                    limits: limitsWithDefaults,
                    features: planFeatures,
                    displayFeatures: displayFeaturesForApi as any,
                    displayFeaturesEn: displayFeaturesEnForApi as any,
                    isActive: formData.isActive,
                    isPopular: formData.isPopular,
                    sortOrder: 0,
                    trialDays: 0,
                    durationDays: formData.durationDays || 30,
                    durationMonths: formData.durationMonths || 1,
                    tier: formData.tier || 'basic'
                };
                await adminService.updatePlan(editingPlan._id, updateData);
                toast.success(t('planUpdated'));
            } else {
                const createData: CreatePlanData = {
                    slug: formData.slug,
                    name: formData.name,
                    nameEn: formData.nameEn,
                    description: formData.description,
                    descriptionEn: formData.descriptionEn,
                    pricing: formData.pricing,
                    limits: limitsWithDefaults,
                    features: planFeatures,
                    displayFeatures: displayFeaturesForApi as any,
                    displayFeaturesEn: displayFeaturesEnForApi as any,
                    isActive: formData.isActive,
                    isPopular: formData.isPopular,
                    sortOrder: 0,
                    trialDays: 0,
                    durationDays: formData.durationDays || 30,
                    durationMonths: formData.durationMonths || 1,
                    tier: formData.tier || 'basic'
                };
                await adminService.createPlan(createData);
                toast.success(t('planCreated'));
            }
            handleCloseDialog();
            loadPlans();
        } catch (error: any) {
            toast.error(error.message || t('error'));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteDialog) return;
        try {
            await adminService.deletePlan(deleteDialog._id);
            toast.success(t('planDeleted'));
            setDeleteDialog(null);
            loadPlans();
        } catch (error: any) {
            toast.error(error.message || t('error'));
        }
    };

    const handleToggleStatus = async (plan: Plan) => {
        try {
            await adminService.togglePlanStatus(plan._id);
            toast.success(plan.isActive ? t('deactivated') : t('activated'));
            loadPlans();
        } catch (error: any) {
            toast.error(error.message || t('error'));
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
    };

    const parseCurrencyInput = (value: string) => {
        // Remove all non-digit characters
        return parseInt(value.replace(/\D/g, '')) || 0;
    };

    const formatCurrencyInput = (value: number) => {
        if (!value) return '';
        return new Intl.NumberFormat('vi-VN').format(value);
    };

    const numberToWords = (num: number): string => {
        if (num === 0) return locale === 'vi' ? 'Miễn phí' : 'Free';

        if (locale === 'vi') {
            const units = ['', 'nghìn', 'triệu', 'tỷ'];
            const ones = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

            const readThreeDigits = (n: number): string => {
                const hundred = Math.floor(n / 100);
                const ten = Math.floor((n % 100) / 10);
                const one = n % 10;

                let result = '';
                if (hundred > 0) {
                    result += ones[hundred] + ' trăm';
                    if (ten === 0 && one > 0) result += ' lẻ';
                }
                if (ten > 1) {
                    result += (result ? ' ' : '') + ones[ten] + ' mươi';
                    if (one === 1) result += ' mốt';
                    else if (one > 0) result += ' ' + ones[one];
                } else if (ten === 1) {
                    result += (result ? ' ' : '') + 'mười';
                    if (one > 0) result += ' ' + ones[one];
                } else if (one > 0) {
                    result += (result ? ' ' : '') + ones[one];
                }
                return result.trim();
            };

            let result = '';
            let unitIndex = 0;

            while (num > 0) {
                const segment = num % 1000;
                if (segment > 0) {
                    const segmentText = readThreeDigits(segment);
                    result = segmentText + (units[unitIndex] ? ' ' + units[unitIndex] : '') + (result ? ' ' + result : '');
                }
                num = Math.floor(num / 1000);
                unitIndex++;
            }

            return result.charAt(0).toUpperCase() + result.slice(1) + ' đồng';
        } else {
            // English version - simple number formatting with VND
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'VND',
                maximumFractionDigits: 0
            }).format(num);
        }
    };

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
                <Box sx={{
                    display: 'flex',
                    gap: 1,
                    flexWrap: 'wrap',
                    justifyContent: { xs: 'stretch', sm: 'flex-end' }
                }}>
                    <Button
                        variant="outlined"
                        startIcon={<RefreshIcon />}
                        onClick={loadPlans}
                        disabled={loading}
                        sx={{ borderRadius: 2, textTransform: 'none', flex: { xs: 1, sm: 'none' } }}
                    >
                        {t('refresh')}
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => handleOpenDialog()}
                        sx={{ borderRadius: 2, textTransform: 'none', flex: { xs: 1, sm: 'none' } }}
                    >
                        {t('addPlan')}
                    </Button>
                </Box>
            </Box>

            {/* Duration Filter Tabs */}
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3, overflow: 'auto', px: 1 }}>
                <Box sx={{
                    display: 'inline-flex',
                    bgcolor: '#f3f4f6',
                    p: 0.5,
                    borderRadius: 2,
                    flexWrap: { xs: 'wrap', md: 'nowrap' },
                    justifyContent: 'center',
                    gap: { xs: 0.5, sm: 0 }
                }}>
                    {DURATION_TABS.map((tab) => (
                        <Button
                            key={tab.id}
                            onClick={() => setSelectedDuration(tab.id)}
                            variant={selectedDuration === tab.id ? 'contained' : 'text'}
                            sx={{
                                minWidth: { xs: 80, sm: 100, md: 120 },
                                textTransform: 'none',
                                fontWeight: selectedDuration === tab.id ? 600 : 400,
                                borderRadius: 1.5,
                                bgcolor: selectedDuration === tab.id ? 'white' : 'transparent',
                                color: selectedDuration === tab.id ? 'primary.main' : 'text.secondary',
                                boxShadow: selectedDuration === tab.id ? 1 : 0,
                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                px: { xs: 1, sm: 2 },
                                py: { xs: 0.5, sm: 1 },
                                '&:hover': {
                                    bgcolor: selectedDuration === tab.id ? 'white' : 'rgba(0,0,0,0.04)'
                                }
                            }}
                        >
                            {locale === 'vi' ? tab.label : tab.labelEn}
                        </Button>
                    ))}
                </Box>
            </Box>

            {/* Stats */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                gap: 2,
                mb: 3
            }}>
                <StatCard icon={CheckIcon} label={t('activePlans')} value={stats?.active || 0} color="#22c55e" />
                <StatCard icon={StarIcon} label={t('premiumPlans')} value={plans.filter(p => p.pricing?.monthly > 0).length} color="#f59e0b" />
            </Box>

            {/* Plans List */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                </Box>
            ) : filteredPlans.length === 0 ? (
                <Alert severity="info">{selectedDuration === 0 ? t('noPlans') : (locale === 'vi' ? 'Không có gói nào cho thời hạn này' : 'No plans for this duration')}</Alert>
            ) : (
                <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                        xs: '1fr',
                        sm: 'repeat(2, 1fr)',
                        lg: 'repeat(3, 1fr)'
                    },
                    gap: { xs: 2, sm: 3 }
                }}>
                    {filteredPlans.map((plan) => (
                        <Card key={plan._id} sx={{
                            borderRadius: 3,
                            border: plan.isPopular ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                            height: '100%',
                            position: 'relative'
                        }}>
                            {plan.isPopular && (
                                <Chip
                                    icon={<StarIcon sx={{ fontSize: 14 }} />}
                                    label={t('popular')}
                                    size="small"
                                    color="primary"
                                    sx={{ position: 'absolute', top: 12, right: 12 }}
                                />
                            )}
                            <CardContent>
                                <Box sx={{ mb: 2 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                        <Typography variant="h6" fontWeight={700}>{plan.name}</Typography>
                                        <Chip
                                            icon={plan.isActive ? <CheckIcon sx={{ fontSize: 14 }} /> : <CancelIcon sx={{ fontSize: 14 }} />}
                                            label={plan.isActive ? t('active') : t('inactive')}
                                            size="small"
                                            color={plan.isActive ? 'success' : 'default'}
                                            variant="outlined"
                                        />
                                    </Box>
                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                        {plan.description}
                                    </Typography>
                                    <Typography variant="h5" fontWeight={700} color="primary">
                                        {formatCurrency(plan.pricing?.monthly || 0)}
                                        <Typography component="span" variant="body2" color="text.secondary">
                                            /{(plan as any).durationMonths > 0
                                                ? `${(plan as any).durationMonths} ${locale === 'vi' ? 'tháng' : (plan as any).durationMonths === 1 ? 'month' : 'months'}`
                                                : (locale === 'vi' ? 'vĩnh viễn' : 'forever')}
                                        </Typography>
                                    </Typography>
                                </Box>

                                <Divider sx={{ my: 2 }} />

                                <Box sx={{ mb: 2 }}>
                                    <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>{t('limits')}:</Typography>
                                    <Typography variant="body2">
                                        • {plan.limits?.images === -1
                                            ? (locale === 'vi' ? 'Không giới hạn ảnh' : 'Unlimited images')
                                            : `${plan.limits?.images || 0} ${t('images')}/${t('month')}`}
                                    </Typography>
                                    <Typography variant="body2">
                                        • {plan.limits?.chatRequests === -1
                                            ? (locale === 'vi' ? 'Không giới hạn chat' : 'Unlimited chats')
                                            : `${plan.limits?.chatRequests || 0} ${t('chats')}/${t('month')}`}
                                    </Typography>
                                    <Typography variant="body2" sx={{ mt: 1, color: 'info.main' }}>
                                        • {plan.durationDays ? t('durationDisplay', { days: plan.durationDays }) : t('durationUnlimited')}
                                    </Typography>
                                </Box>

                                <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                                    <Tooltip title={t('view')}>
                                        <IconButton size="small" onClick={() => setDetailDialog(plan)}>
                                            <VisibilityIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={t('edit')}>
                                        <IconButton size="small" onClick={() => handleOpenDialog(plan)}>
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={plan.isActive ? t('deactivate') : t('activate')}>
                                        <Switch
                                            size="small"
                                            checked={plan.isActive}
                                            onChange={() => handleToggleStatus(plan)}
                                        />
                                    </Tooltip>
                                    <Tooltip title={t('delete')}>
                                        <IconButton size="small" color="error" onClick={() => setDeleteDialog(plan)}>
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            </CardContent>
                        </Card>
                    ))}
                </Box>
            )}

            {/* Create/Edit Dialog */}
            <Dialog
                open={dialogOpen}
                onClose={handleCloseDialog}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        m: { xs: 1, sm: 2 },
                        maxHeight: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 64px)' },
                        width: { xs: 'calc(100% - 16px)', sm: 'auto' }
                    }
                }}
            >
                <DialogTitle sx={{ pb: 1, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>{editingPlan ? t('editPlan') : t('addPlan')}</DialogTitle>
                <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                        {/* Basic Info */}
                        <Typography variant="subtitle2" fontWeight={600}>{t('basicInfo')}</Typography>
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                            gap: 2
                        }}>
                            <TextField
                                fullWidth
                                label={t('slugLabel')}
                                value={formData.slug}
                                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                                disabled={!!editingPlan}
                                placeholder="vd: starter-3-months"
                                helperText={t('slugHelper')}
                                size="small"
                            />
                            <TextField
                                fullWidth
                                label={t('nameLabel')}
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Tên gói (Tiếng Việt)"
                                size="small"
                            />
                            <TextField
                                fullWidth
                                label={t('nameEnLabel')}
                                value={formData.nameEn}
                                onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                                placeholder="Plan name (English)"
                                size="small"
                            />
                        </Box>
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                            gap: 2
                        }}>
                            <FormControl sx={{ flex: '1 1 200px' }}>
                                <InputLabel>{t('tierLabel')}</InputLabel>
                                <Select
                                    value={formData.tier}
                                    label={t('tierLabel')}
                                    onChange={(e) => setFormData({ ...formData, tier: e.target.value })}
                                >
                                    <MenuItem value="free">Free (Miễn phí)</MenuItem>
                                    <MenuItem value="basic">Basic</MenuItem>
                                    <MenuItem value="pro">Pro</MenuItem>
                                    <MenuItem value="premium">Premium</MenuItem>
                                </Select>
                            </FormControl>
                            <FormControl sx={{ flex: '1 1 200px' }}>
                                <InputLabel>{t('durationMonthsLabel')}</InputLabel>
                                <Select
                                    value={formData.durationMonths}
                                    label={t('durationMonthsLabel')}
                                    onChange={(e) => {
                                        const months = Number(e.target.value);
                                        setFormData({
                                            ...formData,
                                            durationMonths: months,
                                            durationDays: months === 0 ? 0 : months === 12 ? 365 : months * 30
                                        });
                                    }}
                                >
                                    <MenuItem value={0}>Lifetime (Không giới hạn)</MenuItem>
                                    <MenuItem value={1}>1 tháng</MenuItem>
                                    <MenuItem value={3}>3 tháng</MenuItem>
                                    <MenuItem value={6}>6 tháng</MenuItem>
                                    <MenuItem value={12}>12 tháng (1 năm)</MenuItem>
                                </Select>
                            </FormControl>
                        </Box>

                        {/* Description Vietnamese */}
                        <TextField
                            fullWidth
                            multiline
                            rows={2}
                            label={t('descriptionLabel')}
                            placeholder={t('descriptionPlaceholder')}
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />

                        {/* Description English */}
                        <TextField
                            fullWidth
                            multiline
                            rows={2}
                            label={t('descriptionEnLabel')}
                            placeholder={t('descriptionEnPlaceholder')}
                            value={formData.descriptionEn}
                            onChange={(e) => setFormData({ ...formData, descriptionEn: e.target.value })}
                        />

                        <TextField
                            fullWidth
                            label={t('priceLabel')}
                            value={formatCurrencyInput(formData.pricing.monthly)}
                            onChange={(e) => setFormData({
                                ...formData,
                                pricing: { ...formData.pricing, monthly: parseCurrencyInput(e.target.value) }
                            })}
                            InputProps={{
                                endAdornment: <InputAdornment position="end">VNĐ</InputAdornment>
                            }}
                            helperText={
                                <Box>
                                    <Typography variant="caption" sx={{ fontStyle: 'italic' }}>
                                        {numberToWords(formData.pricing.monthly)}
                                    </Typography>
                                    {formData.pricing.monthly === 0 && (
                                        <Typography variant="caption" color="primary" sx={{ display: 'block', mt: 0.5 }}>
                                            * {t('enterZeroForFreePlan')}
                                        </Typography>
                                    )}
                                </Box>
                            }
                        />

                        {/* Duration Days - Auto-calculated based on durationMonths */}
                        <TextField
                            fullWidth
                            type="number"
                            label={t('durationLabel')}
                            value={formData.durationDays}
                            onChange={(e) => {
                                const value = e.target.value;
                                setFormData({
                                    ...formData,
                                    durationDays: value === '' ? 0 : parseInt(value, 10)
                                });
                            }}
                            InputProps={{
                                endAdornment: <InputAdornment position="end">{t('durationDays')}</InputAdornment>,
                                inputProps: { min: 0 }
                            }}
                            helperText={
                                <Typography variant="caption" color="text.secondary">
                                    {formData.durationDays === 0
                                        ? t('durationHelperZero')
                                        : t('durationHelperDays', { days: formData.durationDays })}
                                </Typography>
                            }
                        />

                        <Divider sx={{ my: 1 }} />

                        <Typography variant="subtitle2" fontWeight={600}>{t('usageLimits')}</Typography>
                        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                            <TextField
                                sx={{ flex: '1 1 200px' }}
                                type="number"
                                label={t('imagesPerMonth')}
                                value={formData.limits.images || ''}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    limits: { ...formData.limits, images: parseInt(e.target.value) || 0 }
                                })}
                                disabled={formData.limits.isUnlimited}
                                placeholder="0"
                            />
                            <TextField
                                sx={{ flex: '1 1 200px' }}
                                type="number"
                                label={t('chatPerMonth')}
                                value={formData.limits.chatRequests || ''}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    limits: { ...formData.limits, chatRequests: parseInt(e.target.value) || 0 }
                                })}
                                disabled={formData.limits.isUnlimited}
                                placeholder="0"
                            />
                        </Box>
                        <FormControlLabel
                            control={
                                <Checkbox
                                    checked={formData.limits.isUnlimited}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        limits: { ...formData.limits, isUnlimited: e.target.checked }
                                    })}
                                />
                            }
                            label={t('unlimitedCheckbox')}
                        />

                        <Divider sx={{ my: 1 }} />

                        {/* Display Features Vietnamese */}
                        <Typography variant="subtitle2" fontWeight={600}>{t('featureList')} (Tiếng Việt)</Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {formData.displayFeatures.map((feature, index) => (
                                <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Checkbox
                                        checked={feature.enabled}
                                        onChange={(e) => {
                                            const newFeatures = [...formData.displayFeatures];
                                            newFeatures[index].enabled = e.target.checked;
                                            setFormData({ ...formData, displayFeatures: newFeatures });
                                        }}
                                        sx={{ p: 0.5 }}
                                    />
                                    <TextField
                                        size="small"
                                        fullWidth
                                        value={feature.text}
                                        onChange={(e) => {
                                            const newFeatures = [...formData.displayFeatures];
                                            newFeatures[index].text = e.target.value;
                                            setFormData({ ...formData, displayFeatures: newFeatures });
                                        }}
                                        placeholder={t('featurePlaceholder')}
                                    />
                                    <IconButton
                                        size="small"
                                        color="error"
                                        onClick={() => {
                                            const newFeatures = formData.displayFeatures.filter((_, i) => i !== index);
                                            setFormData({ ...formData, displayFeatures: newFeatures });
                                        }}
                                    >
                                        <CloseIcon fontSize="small" />
                                    </IconButton>
                                </Box>
                            ))}
                            <Button
                                size="small"
                                startIcon={<AddIcon />}
                                onClick={() => {
                                    setFormData({
                                        ...formData,
                                        displayFeatures: [...formData.displayFeatures, { text: '', enabled: true }]
                                    });
                                }}
                                sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
                            >
                                {t('addFeature')}
                            </Button>
                        </Box>

                        <Divider sx={{ my: 1 }} />

                        {/* Display Features English */}
                        <Typography variant="subtitle2" fontWeight={600}>{t('featureListEn')} (English)</Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {formData.displayFeaturesEn.map((feature, index) => (
                                <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Checkbox
                                        checked={feature.enabled}
                                        onChange={(e) => {
                                            const newFeatures = [...formData.displayFeaturesEn];
                                            newFeatures[index].enabled = e.target.checked;
                                            setFormData({ ...formData, displayFeaturesEn: newFeatures });
                                        }}
                                        sx={{ p: 0.5 }}
                                    />
                                    <TextField
                                        size="small"
                                        fullWidth
                                        value={feature.text}
                                        onChange={(e) => {
                                            const newFeatures = [...formData.displayFeaturesEn];
                                            newFeatures[index].text = e.target.value;
                                            setFormData({ ...formData, displayFeaturesEn: newFeatures });
                                        }}
                                        placeholder={t('featurePlaceholderEn')}
                                    />
                                    <IconButton
                                        size="small"
                                        color="error"
                                        onClick={() => {
                                            const newFeatures = formData.displayFeaturesEn.filter((_, i) => i !== index);
                                            setFormData({ ...formData, displayFeaturesEn: newFeatures });
                                        }}
                                    >
                                        <CloseIcon fontSize="small" />
                                    </IconButton>
                                </Box>
                            ))}
                            <Button
                                size="small"
                                startIcon={<AddIcon />}
                                onClick={() => {
                                    setFormData({
                                        ...formData,
                                        displayFeaturesEn: [...formData.displayFeaturesEn, { text: '', enabled: true }]
                                    });
                                }}
                                sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
                            >
                                {t('addFeatureEn')}
                            </Button>
                        </Box>

                        <Divider sx={{ my: 1 }} />

                        {/* Status */}
                        <Box sx={{ display: 'flex', gap: 4 }}>
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={formData.isActive}
                                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                    />
                                }
                                label={t('activeToggle')}
                            />
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={formData.isPopular}
                                        onChange={(e) => setFormData({ ...formData, isPopular: e.target.checked })}
                                    />
                                }
                                label={t('popularToggle')}
                            />
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>{t('cancel')}</Button>
                    <Button
                        variant="contained"
                        onClick={handleSave}
                        disabled={saving || !formData.name || (!editingPlan && !formData.slug)}
                    >
                        {saving ? <CircularProgress size={20} /> : t('save')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
                <DialogTitle>{t('deletePlan')}</DialogTitle>
                <DialogContent>
                    <Typography>{t('confirmDelete')} <strong>{deleteDialog?.name}</strong>?</Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialog(null)}>{t('cancel')}</Button>
                    <Button variant="contained" color="error" onClick={handleDelete}>{t('delete')}</Button>
                </DialogActions>
            </Dialog>

            {/* Detail Dialog */}
            <Dialog open={!!detailDialog} onClose={() => setDetailDialog(null)} maxWidth="sm" fullWidth>
                <DialogTitle>{t('planDetails')}</DialogTitle>
                <DialogContent>
                    {detailDialog && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                            <Box sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('nameLabel')}</Typography>
                                <Typography fontWeight={600}>{detailDialog.name}</Typography>
                            </Box>
                            <Box sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('slugLabel')}</Typography>
                                <Typography fontWeight={600}>{detailDialog.slug}</Typography>
                            </Box>
                            <Box sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('price')}</Typography>
                                <Typography fontWeight={600}>{formatCurrency(detailDialog.pricing?.monthly || 0)}/{t('month')}</Typography>
                            </Box>
                            <Box sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('limits')}</Typography>
                                <Typography fontWeight={600}>
                                    {detailDialog.limits?.images} {t('images')}, {detailDialog.limits?.chatRequests} {t('chats')}
                                </Typography>
                            </Box>
                            <Box sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('createdAt')}</Typography>
                                <Typography fontWeight={600}>{new Date(detailDialog.createdAt).toLocaleString('vi-VN')}</Typography>
                            </Box>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDetailDialog(null)}>{t('close')}</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
