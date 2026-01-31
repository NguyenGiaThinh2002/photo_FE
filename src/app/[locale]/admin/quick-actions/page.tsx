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
    IconButton,
    Switch,
    Tooltip,
    FormControlLabel,
    Grid,
    Chip,
    Divider,
    Paper,
    alpha,
    Stack,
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
    Visibility as VisibilityIcon,
    VisibilityOff as VisibilityOffIcon,
    AutoAwesome as AutoAwesomeIcon,
    Numbers as NumbersIcon,
    CheckCircle as CheckCircleIcon,
    Cancel as CancelIcon,
} from '@mui/icons-material';
import { adminService, QuickAction, CreateQuickActionData, UpdateQuickActionData, AIFeature } from '@/services/admin.service';
import toast from 'react-hot-toast';

/** featureType (kebab) -> category (camel) cho quick actions */
function kebabToCamel(s: string): string {
    if (!s?.trim()) return '';
    return s.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

// TextField styles matching the user form
const textFieldStyles = {
    '& .MuiInputBase-root': {
        bgcolor: 'transparent',
        color: 'text.primary',
        '& fieldset': {
            borderColor: 'divider',
        },
        '&:hover fieldset': {
            borderColor: 'primary.main',
        },
        '&.Mui-focused fieldset': {
            borderColor: 'primary.main',
        },
    },
    '& .MuiInputBase-input': {
        bgcolor: 'transparent',
        color: 'text.primary',
    },
    '& .MuiFilledInput-root': {
        bgcolor: 'transparent',
        '&:hover': {
            bgcolor: 'transparent',
        },
        '&.Mui-focused': {
            bgcolor: 'transparent',
        },
    },
    '& .MuiOutlinedInput-root': {
        bgcolor: 'transparent',
        '&:hover': {
            bgcolor: 'transparent',
        },
        '&.Mui-focused': {
            bgcolor: 'transparent',
        },
    },
    '& .MuiInputLabel-root': {
        color: 'text.secondary',
    },
    '& .MuiInputLabel-root.Mui-focused': {
        color: 'primary.main',
    },
    '& .MuiFormHelperText-root': {
        color: 'text.secondary',
    },
};

const StatCard = ({
    icon: Icon,
    label,
    value,
    color,
    bgColor
}: {
    icon: any;
    label: string;
    value: string | number;
    color: string;
    bgColor: string;
}) => (
    <Card
        sx={{
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            background: `linear-gradient(135deg, ${bgColor} 0%, ${alpha(bgColor, 0.7)} 100%)`,
            transition: 'all 0.3s ease',
            '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: 4,
            },
            height: '100%',
        }}
    >
        <CardContent sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, p: { xs: 2, sm: 3 } }}>
            <Box
                sx={{
                    p: { xs: 1, sm: 1.5 },
                    borderRadius: 2,
                    bgcolor: alpha(color, 0.1),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                }}
            >
                <Icon sx={{ color, fontSize: { xs: 24, sm: 32 } }} />
            </Box>
            <Box flex={1} sx={{ minWidth: 0 }}>
                <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom noWrap sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
                    {label}
                </Typography>
                <Typography variant="h4" fontWeight={700} color={color} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem', md: '2.125rem' } }}>
                    {value}
                </Typography>
            </Box>
        </CardContent>
    </Card>
);

export default function QuickActionsPage() {
    const t = useTranslations('admin');
    const locale = useLocale();
    const [actions, setActions] = useState<QuickAction[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteDialog, setDeleteDialog] = useState<QuickAction | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [selectedComponent, setSelectedComponent] = useState<string>('all');
    const [editingAction, setEditingAction] = useState<QuickAction | null>(null);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState<CreateQuickActionData>({
        id: '',
        labelVi: '',
        labelEn: '',
        promptEn: '',
        promptVi: '',
        order: 0,
        isActive: true,
        category: 'generativeFill',
    });
    const [aiFeatures, setAIFeatures] = useState<AIFeature[]>([]);

    // Category options (cố định) + thành phần từ AI features
    const baseCategories = [
        { value: 'generativeFill', labelVi: 'Generative Fill', labelEn: 'Generative Fill' },
        { value: 'backgroundReplace', labelVi: 'Thay nền', labelEn: 'Change Background' },
        { value: 'outfitChange', labelVi: 'Thay trang phục', labelEn: 'Change Outfit' },
        { value: 'hairstyleChange', labelVi: 'Thay đổi kiểu tóc', labelEn: 'Change Hairstyle' },
        { value: 'idPhotoEdit', labelVi: 'Chỉnh sửa ảnh thẻ', labelEn: 'Edit ID Photo' },
        { value: 'babyStudio', labelVi: 'Studio cho Bé', labelEn: 'Baby Studio' },
        { value: 'photoRestore', labelVi: 'Phục chế ảnh', labelEn: 'Photo Restoration' },
        { value: 'poseStudio', labelVi: 'Studio tạo dáng', labelEn: 'Posing Studio' },
        { value: 'trendAi', labelVi: 'Trend AI', labelEn: 'Trend AI' },
    ];
    const baseCategoryComponents: Record<string, Array<{ value: string; labelVi: string; labelEn: string }>> = {
        generativeFill: [
            { value: 'quick-actions', labelVi: 'Quick Actions', labelEn: 'Quick Actions' },
        ],
        backgroundReplace: [
            { value: 'lightingEffects', labelVi: 'Hiệu ứng ánh sáng', labelEn: 'Lighting Effects' },
            { value: 'vipLighting', labelVi: 'Ánh sáng VIP', labelEn: 'VIP Lighting' },
            { value: 'options', labelVi: 'Tùy chọn', labelEn: 'Options' },
            { value: 'negativePrompt', labelVi: 'Negative Prompt', labelEn: 'Negative Prompt' },
        ],
        outfitChange: [
            { value: 'colors', labelVi: 'MÀU SẮC (Colors)', labelEn: 'Colors' },
            { value: 'style', labelVi: 'KIỂU DÁNG (Style)', labelEn: 'Style' },
            { value: 'material', labelVi: 'CHẤT LIỆU (Material)', labelEn: 'Material' },
            { value: 'type', labelVi: 'LOẠI TRANG PHỤC (Outfit Type)', labelEn: 'Outfit Type' },
        ],
        hairstyleChange: [
            { value: 'hair-color', labelVi: 'MÀU TÓC (Hair Color)', labelEn: 'Hair Color' },
            { value: 'hair-style', labelVi: 'KIỂU TÓC (Hair Style)', labelEn: 'Hair Style' },
            { value: 'male-suggestions', labelVi: 'Gợi ý kiểu tóc - Nam (Male Suggestions)', labelEn: 'Male Suggestions' },
            { value: 'female-suggestions', labelVi: 'Gợi ý kiểu tóc - Nữ (Female Suggestions)', labelEn: 'Female Suggestions' },
        ],
        idPhotoEdit: [
            { value: 'outfit', labelVi: 'Trang phục (Outfit)', labelEn: 'Outfit' },
            { value: 'hairstyle', labelVi: 'Kiểu tóc (Hairstyle)', labelEn: 'Hairstyle' },
            { value: 'background-color', labelVi: 'Màu nền (Background Color)', labelEn: 'Background Color' },
            { value: 'detail-editing', labelVi: 'Chỉnh sửa chi tiết (Detail Editing)', labelEn: 'Detail Editing' },
        ],
        babyStudio: [
            { value: 'concepts-boy', labelVi: 'Chọn Concept (Bé trai)', labelEn: 'Concepts (Boy)' },
            { value: 'concepts-girl', labelVi: 'Chọn Concept (Bé gái)', labelEn: 'Concepts (Girl)' },
        ],
        photoRestore: [
            { value: 'recovery-options', labelVi: 'Tùy chọn phục hồi', labelEn: 'Recovery Options' },
            { value: 'background-color', labelVi: 'Màu nền', labelEn: 'Background Color' },
        ],
        poseStudio: [
            { value: 'poses-female', labelVi: 'Dáng cho nữ', labelEn: 'Poses for Female' },
            { value: 'poses-male', labelVi: 'Dáng cho nam', labelEn: 'Poses for Male' },
        ],
        trendAi: [
            { value: 'trends', labelVi: 'Chọn Trend có sẵn', labelEn: 'Available Trends' },
        ],
    };

    const baseValues = new Set(baseCategories.map((c) => c.value));

    // Gộp categories + categoryComponents từ AI features (tính năng mới có thành phần mặc định, admin chỉnh được)
    const categories = [
        ...baseCategories,
        ...aiFeatures
            .filter((f) => {
                const cat = kebabToCamel(f.featureType);
                return cat && !baseValues.has(cat);
            })
            .map((f) => ({
                value: kebabToCamel(f.featureType),
                labelVi: f.nameVi,
                labelEn: f.name,
            })),
    ];
    const categoryComponents: Record<string, Array<{ value: string; labelVi: string; labelEn: string }>> = {
        ...baseCategoryComponents,
        ...Object.fromEntries(
            aiFeatures
                .filter((f) => {
                    const cat = kebabToCamel(f.featureType);
                    return cat && !(cat in baseCategoryComponents);
                })
                .map((f) => {
                    const cat = kebabToCamel(f.featureType);
                    const comps = (f.internalComponents && f.internalComponents.length > 0)
                        ? f.internalComponents.map((c) => ({ value: c.value, labelVi: c.labelVi, labelEn: c.labelEn }))
                        : [{ value: 'default', labelVi: 'Chọn có sẵn', labelEn: 'Available options' }];
                    return [cat, comps] as const;
                })
        ),
    };

    // Get available components for selected category
    const availableComponents = selectedCategory !== 'all' && categoryComponents[selectedCategory]
        ? categoryComponents[selectedCategory]
        : [];

    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Auto-generate ID from label
    const generateIdFromLabel = (label: string): string => {
        if (!label) return '';
        return label
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
            .replace(/[^a-z0-9]+/g, '-') // Replace non-alphanumeric with hyphens
            .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
    };

    // Auto-generate ID when label changes (only when creating)
    useEffect(() => {
        if (!editingAction && (formData.labelVi || formData.labelEn)) {
            const newId = generateIdFromLabel(formData.labelVi || formData.labelEn);
            if (newId && newId !== formData.id) {
                setFormData(prev => ({ ...prev, id: newId }));
            }
        }
    }, [formData.labelVi, formData.labelEn, editingAction]);

    const loadActions = useCallback(async () => {
        try {
            setLoading(true);
            const params: any = {};
            if (selectedCategory !== 'all') {
                params.category = selectedCategory;
            }
            if (selectedComponent !== 'all') {
                params.component = selectedComponent;
            }
            const data = await adminService.getQuickActions(params);
            setActions(data);
        } catch (error: any) {
            console.error('Error loading quick actions:', error);
            toast.error(error.response?.data?.error?.message || 'Failed to load quick actions');
        } finally {
            setLoading(false);
        }
    }, [selectedCategory, selectedComponent]);

    useEffect(() => {
        loadActions();
    }, [loadActions]);

    useEffect(() => {
        loadActions();
    }, [selectedCategory, selectedComponent]);

    useEffect(() => {
        setSelectedComponent('all');
    }, [selectedCategory]);

    useEffect(() => {
        const loadAIFeatures = async () => {
            try {
                const data = await adminService.getAIFeatures({});
                setAIFeatures(data);
            } catch (e) {
                console.error('Failed to load AI features for quick-actions', e);
            }
        };
        loadAIFeatures();
    }, []);

    const handleOpenDialog = (action?: QuickAction) => {
        if (action) {
            setEditingAction(action);
            setFormData({
                id: action.id,
                labelVi: action.labelVi,
                labelEn: action.labelEn,
                promptEn: action.promptEn,
                promptVi: action.promptVi,
                order: action.order || 0,
                isActive: action.isActive,
                category: action.category || 'generativeFill',
                component: action.component || undefined,
            });
        } else {
            // When creating new action, use selected category from page filter
            const defaultCategory = selectedCategory !== 'all' ? selectedCategory as any : 'generativeFill';
            setEditingAction(null);
            setFormData({
                id: '',
                labelVi: '',
                labelEn: '',
                promptEn: '',
                promptVi: '',
                order: 0,
                isActive: true,
                category: defaultCategory,
                component: selectedComponent !== 'all' ? selectedComponent : undefined,
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingAction(null);
    };

    const handleSave = async () => {
        // Auto-generate ID if not provided (for new actions)
        let finalId = formData.id;
        if (!editingAction && !finalId && (formData.labelVi || formData.labelEn)) {
            finalId = generateIdFromLabel(formData.labelVi || formData.labelEn);
        }

        if (!finalId || !formData.labelVi || !formData.labelEn || !formData.promptEn || !formData.promptVi) {
            toast.error(t('quickActions.fillAllFields'));
            return;
        }

        try {
            setSaving(true);
            if (editingAction) {
                const updateData: UpdateQuickActionData = {
                    labelVi: formData.labelVi,
                    labelEn: formData.labelEn,
                    promptEn: formData.promptEn,
                    promptVi: formData.promptVi,
                    order: formData.order,
                    isActive: formData.isActive,
                    category: formData.category,
                    component: formData.component,
                };
                await adminService.updateQuickAction(editingAction.id, updateData);
                toast.success(t('quickActions.updateSuccess'));
            } else {
                // Use auto-generated ID if not provided
                const createData = {
                    ...formData,
                    id: finalId,
                };
                await adminService.createQuickAction(createData);
                toast.success(t('quickActions.createSuccess'));
            }
            handleCloseDialog();
            loadActions();
        } catch (error: any) {
            console.error('Error saving quick action:', error);
            toast.error(error.response?.data?.error?.message || 'Failed to save quick action');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteDialog) return;

        try {
            await adminService.deleteQuickAction(deleteDialog.id);
            toast.success(t('quickActions.deleteSuccess'));
            setDeleteDialog(null);
            loadActions();
        } catch (error: any) {
            console.error('Error deleting quick action:', error);
            toast.error(error.response?.data?.error?.message || 'Failed to delete quick action');
        }
    };

    const handleToggleStatus = async (action: QuickAction) => {
        try {
            await adminService.toggleQuickActionStatus(action.id);
            toast.success(
                `${t('quickActions.quickAction')} ${!action.isActive ? t('quickActions.activated') : t('quickActions.deactivated')}`
            );
            loadActions();
        } catch (error: any) {
            console.error('Error toggling quick action status:', error);
            toast.error(error.response?.data?.error?.message || 'Failed to toggle status');
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
            {/* Header */}
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', md: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { xs: 'stretch', md: 'center' },
                    mb: { xs: 3, md: 4 },
                    gap: 2
                }}
            >
                <Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.125rem' } }}>
                        {t('quickActions.title')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                        {t('quickActions.description')}
                    </Typography>
                </Box>
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    alignItems={{ xs: 'stretch', sm: 'center' }}
                    sx={{ width: { xs: '100%', md: 'auto' } }}
                >
                    <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 180, md: 200 } }}>
                        <InputLabel sx={{ fontSize: { xs: '0.8rem', sm: '1rem' } }}>{t('quickActions.selectPart')}</InputLabel>
                        <Select
                            value={selectedCategory}
                            label={t('quickActions.selectPart')}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            sx={{ ...textFieldStyles, fontSize: { xs: '0.85rem', sm: '1rem' } }}
                        >
                            <MenuItem value="all">{t('quickActions.all')}</MenuItem>
                            {categories.map((cat) => (
                                <MenuItem key={cat.value} value={cat.value}>
                                    {locale === 'vi' ? cat.labelVi : cat.labelEn}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    {availableComponents.length > 0 && (
                        <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 180, md: 200 } }}>
                            <InputLabel sx={{ fontSize: { xs: '0.8rem', sm: '1rem' } }}>{t('quickActions.selectComponent')}</InputLabel>
                            <Select
                                value={selectedComponent}
                                label={t('quickActions.selectComponent')}
                                onChange={(e) => setSelectedComponent(e.target.value)}
                                sx={{ ...textFieldStyles, fontSize: { xs: '0.85rem', sm: '1rem' } }}
                            >
                                <MenuItem value="all">{t('quickActions.all')}</MenuItem>
                                {availableComponents.map((comp) => (
                                    <MenuItem key={comp.value} value={comp.value}>
                                        {locale === 'vi' ? comp.labelVi : comp.labelEn}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}
                    <Stack direction="row" spacing={1} sx={{ justifyContent: { xs: 'space-between', sm: 'flex-end' } }}>
                        <Button
                            variant="outlined"
                            startIcon={<RefreshIcon />}
                            onClick={loadActions}
                            disabled={loading}
                            sx={{ borderRadius: 2, flex: { xs: 1, sm: 'none' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                        >
                            {t('quickActions.refresh')}
                        </Button>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => handleOpenDialog()}
                            sx={{
                                borderRadius: 2,
                                flex: { xs: 1, sm: 'none' },
                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                '&:hover': {
                                    background: 'linear-gradient(135deg, #5568d3 0%, #653a8f 100%)',
                                },
                            }}
                        >
                            {t('quickActions.addQuickAction')}
                        </Button>
                    </Stack>
                </Stack>
            </Box>

            {/* Stats */}
            <Grid container spacing={{ xs: 1.5, sm: 3 }} sx={{ mb: { xs: 3, md: 4 } }}>
                <Grid size={{ xs: 6, sm: 4 }}>
                    <StatCard
                        icon={AutoAwesomeIcon}
                        label={t('quickActions.total')}
                        value={actions.length}
                        color="#667eea"
                        bgColor="#f0f4ff"
                    />
                </Grid>
                <Grid size={{ xs: 6, sm: 4 }}>
                    <StatCard
                        icon={CheckCircleIcon}
                        label={t('quickActions.active')}
                        value={actions.filter(a => a.isActive).length}
                        color="#10b981"
                        bgColor="#f0fdf4"
                    />
                </Grid>
                <Grid size={{ xs: 6, sm: 4 }}>
                    <StatCard
                        icon={CancelIcon}
                        label={t('quickActions.inactive')}
                        value={actions.filter(a => !a.isActive).length}
                        color="#ef4444"
                        bgColor="#fef2f2"
                    />
                </Grid>
            </Grid>

            {/* Actions List */}
            {actions.length === 0 ? (
                <Paper
                    sx={{
                        p: 6,
                        textAlign: 'center',
                        borderRadius: 3,
                        bgcolor: alpha('#667eea', 0.05),
                        border: '2px dashed',
                        borderColor: alpha('#667eea', 0.3),
                    }}
                >
                    <AutoAwesomeIcon sx={{ fontSize: 64, color: alpha('#667eea', 0.5), mb: 2 }} />
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                        {t('quickActions.noQuickActions')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mb={3}>
                        {t('quickActions.getStarted')}
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => handleOpenDialog()}
                        sx={{ borderRadius: 2 }}
                    >
                        {t('quickActions.addQuickAction')}
                    </Button>
                </Paper>
            ) : (
                <Grid container spacing={{ xs: 1.5, sm: 2, md: 3 }}>
                    {actions.map((action) => (
                        <Grid size={{ xs: 6, sm: 6, md: 6, lg: 4 }} key={action.id}>
                            <Card
                                sx={{
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    borderRadius: { xs: 2, sm: 3 },
                                    border: action.isActive
                                        ? '2px solid #10b981'
                                        : '1px solid',
                                    borderColor: action.isActive
                                        ? '#10b981'
                                        : 'divider',
                                    transition: 'all 0.3s ease',
                                    position: 'relative',
                                    overflow: 'visible',
                                    '&:hover': {
                                        transform: 'translateY(-4px)',
                                        boxShadow: 6,
                                        borderColor: action.isActive ? '#10b981' : '#667eea',
                                    },
                                }}
                            >
                                {action.isActive && (
                                    <Chip
                                        label={t('quickActions.activeLabel')}
                                        color="success"
                                        size="small"
                                        icon={<CheckCircleIcon />}
                                        sx={{
                                            position: 'absolute',
                                            top: -10,
                                            right: { xs: 8, sm: 16 },
                                            fontWeight: 600,
                                            fontSize: { xs: '0.65rem', sm: '0.75rem' },
                                            '& .MuiChip-icon': { fontSize: { xs: 14, sm: 18 } },
                                        }}
                                    />
                                )}
                                <CardContent sx={{ flex: 1, p: { xs: 1.5, sm: 2, md: 3 } }}>
                                    <Box display="flex" justifyContent="space-between" alignItems="start" mb={{ xs: 1, sm: 2 }}>
                                        <Box flex={1} minWidth={0}>
                                            <Typography variant="h6" fontWeight={700} gutterBottom sx={{ fontSize: { xs: '0.85rem', sm: '1rem', md: '1.25rem' }, lineHeight: 1.3 }}>
                                                {locale === 'vi' ? action.labelVi : action.labelEn}
                                            </Typography>
                                            <Box display="flex" gap={0.5} flexWrap="wrap">
                                                <Chip
                                                    label={`ID: ${action.id}`}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: alpha('#667eea', 0.1),
                                                        color: '#667eea',
                                                        fontWeight: 500,
                                                        fontSize: { xs: '0.55rem', sm: '0.65rem', md: '0.7rem' },
                                                        height: { xs: 18, sm: 22, md: 24 },
                                                    }}
                                                />
                                                {action.category && (
                                                    <Chip
                                                        label={categories.find(c => c.value === action.category)?.[locale === 'vi' ? 'labelVi' : 'labelEn'] || action.category}
                                                        size="small"
                                                        sx={{
                                                            bgcolor: alpha('#f59e0b', 0.1),
                                                            color: '#f59e0b',
                                                            fontWeight: 500,
                                                            fontSize: { xs: '0.55rem', sm: '0.65rem', md: '0.7rem' },
                                                            height: { xs: 18, sm: 22, md: 24 },
                                                        }}
                                                    />
                                                )}
                                                {action.component && (
                                                    <Chip
                                                        label={categoryComponents[action.category || '']?.find(c => c.value === action.component)?.[locale === 'vi' ? 'labelVi' : 'labelEn'] || action.component}
                                                        size="small"
                                                        sx={{
                                                            bgcolor: alpha('#8b5cf6', 0.1),
                                                            color: '#8b5cf6',
                                                            fontWeight: 500,
                                                            fontSize: { xs: '0.55rem', sm: '0.65rem', md: '0.7rem' },
                                                            height: { xs: 18, sm: 22, md: 24 },
                                                        }}
                                                    />
                                                )}
                                            </Box>
                                        </Box>
                                    </Box>

                                    <Divider sx={{ my: { xs: 1, sm: 1.5, md: 2 } }} />

                                    <Box mb={{ xs: 1, sm: 2 }}>
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={600}
                                            gutterBottom
                                            display="block"
                                            sx={{ fontSize: { xs: '0.6rem', sm: '0.7rem', md: '0.75rem' } }}
                                        >
                                            {t('quickActions.promptVi')}
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                mb: { xs: 1, sm: 1.5 },
                                                display: '-webkit-box',
                                                WebkitLineClamp: { xs: 2, md: 2 },
                                                WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden',
                                                fontSize: { xs: '0.7rem', sm: '0.8rem', md: '0.875rem' },
                                                lineHeight: 1.4,
                                            }}
                                        >
                                            {action.promptVi}
                                        </Typography>
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={600}
                                            gutterBottom
                                            display="block"
                                            sx={{ fontSize: { xs: '0.6rem', sm: '0.7rem', md: '0.75rem' } }}
                                        >
                                            {t('quickActions.promptEn')}
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                display: '-webkit-box',
                                                WebkitLineClamp: { xs: 2, md: 2 },
                                                WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden',
                                                fontSize: { xs: '0.7rem', sm: '0.8rem', md: '0.875rem' },
                                                lineHeight: 1.4,
                                            }}
                                        >
                                            {action.promptEn}
                                        </Typography>
                                    </Box>

                                    <Box
                                        display="flex"
                                        alignItems="center"
                                        gap={0.5}
                                        mb={{ xs: 1, sm: 2 }}
                                        sx={{
                                            p: { xs: 0.5, sm: 1 },
                                            bgcolor: alpha('#667eea', 0.05),
                                            borderRadius: 1,
                                        }}
                                    >
                                        <NumbersIcon sx={{ fontSize: { xs: 12, sm: 16 }, color: 'text.secondary' }} />
                                        <Typography variant="caption" color="text.secondary" fontWeight={500} sx={{ fontSize: { xs: '0.6rem', sm: '0.75rem' } }}>
                                            {t('quickActions.order')} <strong>{action.order}</strong>
                                        </Typography>
                                    </Box>

                                    <Divider sx={{ my: { xs: 1, sm: 1.5, md: 2 } }} />

                                    <Stack direction="row" spacing={{ xs: 0.5, sm: 1 }} justifyContent="flex-end" flexWrap="wrap">
                                        <Tooltip title={t('quickActions.toggleActive')}>
                                            <IconButton
                                                size="small"
                                                onClick={() => handleToggleStatus(action)}
                                                sx={{
                                                    bgcolor: action.isActive
                                                        ? alpha('#10b981', 0.1)
                                                        : alpha('#6b7280', 0.1),
                                                    color: action.isActive ? '#10b981' : '#6b7280',
                                                    p: { xs: 0.5, sm: 1 },
                                                    '&:hover': {
                                                        bgcolor: action.isActive
                                                            ? alpha('#10b981', 0.2)
                                                            : alpha('#6b7280', 0.2),
                                                    },
                                                }}
                                            >
                                                {action.isActive ? <VisibilityIcon sx={{ fontSize: { xs: 16, sm: 20 } }} /> : <VisibilityOffIcon sx={{ fontSize: { xs: 16, sm: 20 } }} />}
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title={t('quickActions.edit')}>
                                            <IconButton
                                                size="small"
                                                onClick={() => handleOpenDialog(action)}
                                                sx={{
                                                    bgcolor: alpha('#667eea', 0.1),
                                                    color: '#667eea',
                                                    p: { xs: 0.5, sm: 1 },
                                                    '&:hover': {
                                                        bgcolor: alpha('#667eea', 0.2),
                                                    },
                                                }}
                                            >
                                                <EditIcon sx={{ fontSize: { xs: 16, sm: 20 } }} />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title={t('quickActions.delete')}>
                                            <IconButton
                                                size="small"
                                                onClick={() => setDeleteDialog(action)}
                                                sx={{
                                                    bgcolor: alpha('#ef4444', 0.1),
                                                    color: '#ef4444',
                                                    p: { xs: 0.5, sm: 1 },
                                                    '&:hover': {
                                                        bgcolor: alpha('#ef4444', 0.2),
                                                    },
                                                }}
                                            >
                                                <DeleteIcon sx={{ fontSize: { xs: 16, sm: 20 } }} />
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}

            {/* Add/Edit Dialog */}
            <Dialog
                open={dialogOpen}
                onClose={handleCloseDialog}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        boxShadow: 24,
                        m: { xs: 1, sm: 2, md: 3 },
                        maxHeight: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 32px)' },
                    }
                }}
            >
                <DialogTitle
                    sx={{
                        pb: 1,
                        bgcolor: 'background.paper',
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        p: { xs: 2, sm: 2.5 },
                    }}
                >
                    <Box display="flex" alignItems="center" gap={1}>
                        <AutoAwesomeIcon sx={{ color: '#667eea', fontSize: { xs: 20, sm: 24 } }} />
                        <Typography variant="h6" fontWeight={700} sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                            {editingAction
                                ? t('quickActions.edit')
                                : t('quickActions.addQuickAction')}
                        </Typography>
                    </Box>
                </DialogTitle>
                <DialogContent sx={{
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    pt: 3,
                    p: { xs: 2, sm: 3 },
                }}>
                    <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                        {/* Show ID field only when editing, completely hide when creating */}
                        {editingAction && (
                            <TextField
                                label={t('quickActions.idLabel')}
                                value={formData.id}
                                disabled={true}
                                fullWidth
                                helperText={t('quickActions.idHelper')}
                                sx={textFieldStyles}
                            />
                        )}
                        {/* Show category selector only when editing, show read-only info when creating */}
                        {editingAction ? (
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <FormControl fullWidth required>
                                        <InputLabel>{t('quickActions.partCategory')}</InputLabel>
                                        <Select
                                            value={formData.category || 'generativeFill'}
                                            label={t('quickActions.partCategory')}
                                            onChange={(e) => {
                                                const newCategory = e.target.value as any;
                                                setFormData({
                                                    ...formData,
                                                    category: newCategory,
                                                    component: undefined // Reset component when category changes
                                                });
                                            }}
                                            sx={textFieldStyles}
                                        >
                                            {categories.map((cat) => (
                                                <MenuItem key={cat.value} value={cat.value}>
                                                    {locale === 'vi' ? cat.labelVi : cat.labelEn}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Grid>
                                {categoryComponents[formData.category || ''] && (
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <FormControl fullWidth>
                                            <InputLabel>{t('quickActions.component')}</InputLabel>
                                            <Select
                                                value={formData.component || ''}
                                                label={t('quickActions.component')}
                                                onChange={(e) => setFormData({ ...formData, component: e.target.value || undefined })}
                                                sx={textFieldStyles}
                                            >
                                                <MenuItem value="">
                                                    <em>{t('quickActions.none')}</em>
                                                </MenuItem>
                                                {categoryComponents[formData.category || ''].map((comp) => (
                                                    <MenuItem key={comp.value} value={comp.value}>
                                                        {locale === 'vi' ? comp.labelVi : comp.labelEn}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                )}
                            </Grid>
                        ) : (
                            <>
                                {/* Show selected category as read-only info when creating */}
                                <Box sx={{
                                    p: 2,
                                    bgcolor: alpha('#667eea', 0.1),
                                    borderRadius: 2,
                                    border: '1px solid',
                                    borderColor: alpha('#667eea', 0.3),
                                }}>
                                    <Typography variant="body2" color="text.secondary" gutterBottom>
                                        {t('quickActions.selectedPart')}
                                    </Typography>
                                    <Typography variant="body1" fontWeight={600} color="primary">
                                        {categories.find(c => c.value === formData.category)?.[locale === 'vi' ? 'labelVi' : 'labelEn'] || formData.category}
                                    </Typography>
                                </Box>
                                {/* Component selector when creating */}
                                {categoryComponents[formData.category || ''] && (
                                    <FormControl fullWidth>
                                        <InputLabel>{t('quickActions.component')}</InputLabel>
                                        <Select
                                            value={formData.component || ''}
                                            label={t('quickActions.component')}
                                            onChange={(e) => setFormData({ ...formData, component: e.target.value || undefined })}
                                            sx={textFieldStyles}
                                        >
                                            <MenuItem value="">
                                                <em>{t('quickActions.none')}</em>
                                            </MenuItem>
                                            {categoryComponents[formData.category || ''].map((comp) => (
                                                <MenuItem key={comp.value} value={comp.value}>
                                                    {locale === 'vi' ? comp.labelVi : comp.labelEn}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                )}
                            </>
                        )}
                        <Grid container spacing={2}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    label={t('quickActions.labelVi')}
                                    value={formData.labelVi}
                                    onChange={(e) => setFormData({ ...formData, labelVi: e.target.value })}
                                    required
                                    fullWidth
                                    sx={textFieldStyles}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    label={t('quickActions.labelEn')}
                                    value={formData.labelEn}
                                    onChange={(e) => setFormData({ ...formData, labelEn: e.target.value })}
                                    required
                                    fullWidth
                                    sx={textFieldStyles}
                                />
                            </Grid>
                        </Grid>
                        <TextField
                            label={t('quickActions.promptViLabel')}
                            value={formData.promptVi}
                            onChange={(e) => setFormData({ ...formData, promptVi: e.target.value })}
                            required
                            fullWidth
                            multiline
                            rows={3}
                            helperText={t('quickActions.promptViHelper')}
                            sx={{ ...textFieldStyles, '& textarea': { fontSize: { xs: '0.85rem', sm: '1rem' } } }}
                        />
                        <TextField
                            label={t('quickActions.promptEnLabel')}
                            value={formData.promptEn}
                            onChange={(e) => setFormData({ ...formData, promptEn: e.target.value })}
                            required
                            fullWidth
                            multiline
                            rows={3}
                            helperText={t('quickActions.promptEnHelper')}
                            sx={{ ...textFieldStyles, '& textarea': { fontSize: { xs: '0.85rem', sm: '1rem' } } }}
                        />
                        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: { xs: 'stretch', sm: 'center' } }}>
                            <TextField
                                label={t('quickActions.order')}
                                type="number"
                                value={formData.order}
                                onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                                sx={{
                                    flex: 1,
                                    ...textFieldStyles
                                }}
                                helperText={t('quickActions.displayOrder')}
                            />
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={formData.isActive}
                                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                        color="success"
                                    />
                                }
                                label={t('quickActions.activeLabel')}
                                sx={{ flex: 1 }}
                            />
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions
                    sx={{
                        px: 3,
                        pb: 2.5,
                        pt: 2,
                        bgcolor: 'background.paper',
                        borderTop: '1px solid',
                        borderColor: 'divider',
                    }}
                >
                    <Button
                        onClick={handleCloseDialog}
                        disabled={saving}
                        sx={{ borderRadius: 2 }}
                    >
                        {t('quickActions.cancel')}
                    </Button>
                    <Button
                        onClick={handleSave}
                        variant="contained"
                        disabled={saving}
                        startIcon={saving ? <CircularProgress size={16} /> : null}
                        sx={{
                            borderRadius: 2,
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            '&:hover': {
                                background: 'linear-gradient(135deg, #5568d3 0%, #653a8f 100%)',
                            },
                        }}
                    >
                        {saving ? t('quickActions.saving') : t('quickActions.save')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={!!deleteDialog}
                onClose={() => setDeleteDialog(null)}
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        boxShadow: 24,
                    }
                }}
            >
                <DialogTitle
                    sx={{
                        pb: 1,
                        bgcolor: 'background.paper',
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                    }}
                >
                    <Typography variant="h6" fontWeight={700} color="error">
                        {t('quickActions.confirmDelete')}
                    </Typography>
                </DialogTitle>
                <DialogContent sx={{ bgcolor: 'background.paper' }}>
                    <Typography>
                        {t('quickActions.confirmDeleteMessage', {
                            label: locale === 'vi' ? (deleteDialog?.labelVi || deleteDialog?.labelEn || '') : (deleteDialog?.labelEn || deleteDialog?.labelVi || '')
                        })}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        {t('quickActions.cannotUndo')}
                    </Typography>
                </DialogContent>
                <DialogActions
                    sx={{
                        px: 3,
                        pb: 2.5,
                        pt: 2,
                        bgcolor: 'background.paper',
                        borderTop: '1px solid',
                        borderColor: 'divider',
                    }}
                >
                    <Button
                        onClick={() => setDeleteDialog(null)}
                        sx={{ borderRadius: 2 }}
                    >
                        {t('quickActions.cancel')}
                    </Button>
                    <Button
                        onClick={handleDelete}
                        variant="contained"
                        color="error"
                        sx={{ borderRadius: 2 }}
                    >
                        {t('quickActions.delete')}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
