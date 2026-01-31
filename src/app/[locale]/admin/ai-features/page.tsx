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
    useTheme,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Refresh as RefreshIcon,
    Visibility as VisibilityIcon,
    VisibilityOff as VisibilityOffIcon,
    Image as ImageIcon,
    CheckCircle as CheckCircleIcon,
    Numbers as NumbersIcon,
} from '@mui/icons-material';
import { adminService, AIFeature, CreateAIFeatureData, InternalComponent, UpdateAIFeatureData } from '@/services/admin.service';
import toast from 'react-hot-toast';
import {
    Sparkles,
    Image as ImageIconLucide,
    Shirt,
    Layers,
    Scissors,
    CreditCard,
    Baby,
    RefreshCw,
    User,
    TrendingUp,
    Wand2,
    Palette,
    Camera,
    Brush,
    Sparkle,
    Zap,
    Star,
    Heart,
    Sun,
    Moon,
} from 'lucide-react';

// Icon mapping - available icons for selection
const AVAILABLE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
    'sparkles': Sparkles,
    'image': ImageIconLucide,
    'shirt': Shirt,
    'layers': Layers,
    'scissors': Scissors,
    'credit-card': CreditCard,
    'baby': Baby,
    'refresh-cw': RefreshCw,
    'user': User,
    'trending-up': TrendingUp,
    'wand-2': Wand2,
    'palette': Palette,
    'camera': Camera,
    'brush': Brush,
    'sparkle': Sparkle,
    'zap': Zap,
    'star': Star,
    'heart': Heart,
    'sun': Sun,
    'moon': Moon,
};

const ICON_NAMES = Object.keys(AVAILABLE_ICONS);

/** Tạo ID (kebab-case) từ tên, dùng khi thêm tính năng mới */
function slugify(s: string): string {
    if (!s?.trim()) return '';
    return s
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

const DEFAULT_INTERNAL_COMPONENTS: InternalComponent[] = [
    { value: 'default', labelVi: 'Chọn có sẵn', labelEn: 'Available options', order: 0 },
];

// TextField styles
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
    '& .MuiInputLabel-root': {
        color: 'text.secondary',
    },
    '& .MuiInputLabel-root.Mui-focused': {
        color: 'primary.main',
    },
};

export default function AIFeaturesPage() {
    const t = useTranslations('admin');
    const locale = useLocale();
    const theme = useTheme();
    const [features, setFeatures] = useState<AIFeature[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteDialog, setDeleteDialog] = useState<AIFeature | null>(null);
    const [editingFeature, setEditingFeature] = useState<AIFeature | null>(null);
    const [saving, setSaving] = useState(false);
    const [showInactive, setShowInactive] = useState(false);
    const [formData, setFormData] = useState<CreateAIFeatureData & { internalComponents: InternalComponent[] }>({
        featureType: '',
        name: '',
        nameVi: '',
        description: '',
        descriptionVi: '',
        icon: 'sparkles',
        requiresReference: false,
        displayOrder: 0,
        isActive: true,
        internalComponents: [...DEFAULT_INTERNAL_COMPONENTS],
    });
    const [iconPickerOpen, setIconPickerOpen] = useState(false);

    const loadFeatures = useCallback(async () => {
        try {
            setLoading(true);
            const params: any = {};
            if (!showInactive) {
                params.isActive = true;
            }
            const data = await adminService.getAIFeatures(params);
            setFeatures(data.sort((a, b) => a.displayOrder - b.displayOrder));
        } catch (error: any) {
            console.error('Error loading AI features:', error);
            toast.error(error.response?.data?.error?.message || 'Failed to load AI features');
        } finally {
            setLoading(false);
        }
    }, [showInactive]);

    useEffect(() => {
        loadFeatures();
    }, [loadFeatures]);

    // Tự động sinh Feature Type (ID) từ tên khi thêm mới
    useEffect(() => {
        if (!editingFeature && dialogOpen) {
            const base = formData.name?.trim() || formData.nameVi?.trim() || '';
            setFormData((prev) => ({ ...prev, featureType: slugify(base) }));
        }
    }, [formData.name, formData.nameVi, editingFeature, dialogOpen]);

    // Tự động sinh value cho thành phần đầu tiên từ labelVi hoặc labelEn (chỉ khi value rỗng hoặc là default)
    useEffect(() => {
        if (formData.internalComponents && formData.internalComponents.length > 0 && dialogOpen) {
            const firstComp = formData.internalComponents[0];
            const base = firstComp.labelVi?.trim() || firstComp.labelEn?.trim() || '';
            if (base && (!firstComp.value || firstComp.value === 'default')) {
                const autoValue = slugify(base) || 'default';
                if (firstComp.value !== autoValue) {
                    const next = [...formData.internalComponents];
                    next[0] = { ...next[0], value: autoValue };
                    setFormData((prev) => ({ ...prev, internalComponents: next }));
                }
            }
        }
    }, [formData.internalComponents?.[0]?.labelVi, formData.internalComponents?.[0]?.labelEn, dialogOpen]);

    const handleOpenDialog = (feature?: AIFeature) => {
        if (feature) {
            setEditingFeature(feature);
            setFormData({
                featureType: feature.featureType,
                name: feature.name,
                nameVi: feature.nameVi,
                description: feature.description || '',
                descriptionVi: feature.descriptionVi || '',
                icon: feature.icon,
                requiresReference: feature.requiresReference,
                displayOrder: feature.displayOrder,
                isActive: feature.isActive,
                internalComponents: (feature.internalComponents && feature.internalComponents.length > 0)
                    ? [feature.internalComponents[0]] // Chỉ lấy thành phần đầu tiên
                    : [...DEFAULT_INTERNAL_COMPONENTS],
            });
        } else {
            setEditingFeature(null);
            const maxOrder = features.length > 0
                ? Math.max(...features.map(f => f.displayOrder || 0))
                : -1;
            setFormData({
                featureType: '',
                name: '',
                nameVi: '',
                description: '',
                descriptionVi: '',
                icon: 'sparkles',
                requiresReference: false,
                displayOrder: maxOrder + 1,
                isActive: true,
                internalComponents: [...DEFAULT_INTERNAL_COMPONENTS],
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingFeature(null);
        setIconPickerOpen(false);
    };

    const handleSave = async () => {
        if (!formData.featureType || !formData.name || !formData.nameVi || !formData.icon) {
            toast.error('Please fill in all required fields');
            return;
        }

        try {
            setSaving(true);
            const featuresCountBefore = features.length;

            const payload = {
                ...formData,
                // Chỉ lấy thành phần đầu tiên khi save
                internalComponents: formData.internalComponents?.length
                    ? [formData.internalComponents[0]]
                    : DEFAULT_INTERNAL_COMPONENTS,
            };
            if (editingFeature) {
                await adminService.updateAIFeature(editingFeature._id, payload);
                toast.success('AI Feature updated successfully');
            } else {
                console.log(`Creating new feature. Current features count: ${featuresCountBefore}`);
                await adminService.createAIFeature(payload);
                toast.success('AI Feature created successfully');
            }
            handleCloseDialog();

            // Reload features to ensure we have the latest data
            await loadFeatures();

            // Verify features are still there
            console.log(`Features after save: ${features.length}`);
        } catch (error: any) {
            console.error('Error saving AI feature:', error);
            toast.error(error.response?.data?.error?.message || 'Failed to save AI feature');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteDialog) return;

        try {
            await adminService.deleteAIFeature(deleteDialog._id);
            toast.success('AI Feature deleted successfully');
            setDeleteDialog(null);
            loadFeatures();
        } catch (error: any) {
            console.error('Error deleting AI feature:', error);
            toast.error(error.response?.data?.error?.message || 'Failed to delete AI feature');
        }
    };

    const handleToggleStatus = async (feature: AIFeature) => {
        try {
            await adminService.toggleAIFeatureStatus(feature._id);
            toast.success(`AI Feature ${feature.isActive ? 'deactivated' : 'activated'}`);
            loadFeatures();
        } catch (error: any) {
            console.error('Error toggling feature status:', error);
            toast.error(error.response?.data?.error?.message || 'Failed to toggle feature status');
        }
    };

    const getIconComponent = (iconName: string) => {
        const IconComponent = AVAILABLE_ICONS[iconName] || Sparkles;
        return <IconComponent className="w-5 h-5" />;
    };

    return (
        <Box>
            <Box sx={{
                display: 'flex',
                flexDirection: { xs: 'column', lg: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', lg: 'center' },
                mb: { xs: 3, md: 4 },
                gap: 2
            }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} mb={1} sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.125rem' } }}>
                        Quản lý tính năng chỉnh sửa ảnh AI
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                        Quản lý tên và icon của các tính năng chỉnh sửa ảnh AI
                    </Typography>
                </Box>
                <Box sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    gap: 2,
                    alignItems: { xs: 'stretch', sm: 'center' }
                }}>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={showInactive}
                                onChange={(e) => setShowInactive(e.target.checked)}
                            />
                        }
                        label={<Typography sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Hiển thị tính năng không hoạt động</Typography>}
                        sx={{ m: 0 }}
                    />
                    <Stack direction="row" spacing={1} sx={{ justifyContent: { xs: 'space-between', sm: 'flex-end' } }}>
                        <Button
                            variant="outlined"
                            startIcon={<RefreshIcon />}
                            onClick={loadFeatures}
                            disabled={loading}
                            sx={{ flex: { xs: 1, sm: 'none' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                        >
                            Làm mới
                        </Button>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => handleOpenDialog()}
                            sx={{ flex: { xs: 1, sm: 'none' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                        >
                            Thêm tính năng
                        </Button>
                    </Stack>
                </Box>
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <Grid container spacing={3}>
                    {features.map((feature) => (
                        <Grid size={{ xs: 12, md: 6, lg: 4 }} key={feature._id}>
                            <Card
                                sx={{
                                    width: '100%',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    borderRadius: 3,
                                    border: feature.isActive
                                        ? '2px solid #10b981'
                                        : '1px solid',
                                    borderColor: feature.isActive
                                        ? '#10b981'
                                        : 'divider',
                                    transition: 'all 0.3s ease',
                                    position: 'relative',
                                    overflow: 'visible',
                                    '&:hover': {
                                        transform: 'translateY(-4px)',
                                        boxShadow: 6,
                                        borderColor: feature.isActive ? '#10b981' : '#667eea',
                                    },
                                    opacity: feature.isActive ? 1 : 0.7,
                                }}
                            >
                                {feature.isActive && (
                                    <Chip
                                        label="Hoạt động"
                                        color="success"
                                        size="small"
                                        icon={<CheckCircleIcon />}
                                        sx={{
                                            position: 'absolute',
                                            top: -10,
                                            right: 16,
                                            fontWeight: 600,
                                        }}
                                    />
                                )}
                                <CardContent sx={{ flex: 1, p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column' }}>
                                    <Box display="flex" alignItems="center" gap={{ xs: 1.5, sm: 2 }} mb={2}>
                                        <Box
                                            sx={{
                                                p: { xs: 1.5, sm: 2 },
                                                borderRadius: 2,
                                                bgcolor: alpha('#667eea', 0.1),
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                minWidth: { xs: 44, sm: 56 },
                                                height: { xs: 44, sm: 56 },
                                                flexShrink: 0,
                                            }}
                                        >
                                            {getIconComponent(feature.icon)}
                                        </Box>
                                        <Box flex={1} minWidth={0}>
                                            <Typography variant="h6" fontWeight={700} gutterBottom sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                                                {locale === 'vi' ? feature.nameVi : feature.name}
                                            </Typography>
                                            <Box display="flex" gap={0.5} flexWrap="wrap">
                                                <Chip
                                                    label={`ID: ${feature.featureType}`}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: alpha('#667eea', 0.1),
                                                        color: '#667eea',
                                                        fontWeight: 500,
                                                        fontSize: { xs: '0.6rem', sm: '0.7rem' },
                                                        height: { xs: 20, sm: 24 },
                                                    }}
                                                />
                                                {feature.requiresReference && (
                                                    <Chip
                                                        label="Cần ảnh"
                                                        size="small"
                                                        sx={{
                                                            bgcolor: alpha('#8b5cf6', 0.1),
                                                            color: '#8b5cf6',
                                                            fontWeight: 500,
                                                            fontSize: { xs: '0.6rem', sm: '0.7rem' },
                                                            height: { xs: 20, sm: 24 },
                                                        }}
                                                    />
                                                )}
                                            </Box>
                                        </Box>
                                    </Box>

                                    <Divider sx={{ my: 2 }} />

                                    <Box flex={1} mb={2}>
                                        {feature.description && (
                                            <Box mb={2}>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    fontWeight={600}
                                                    gutterBottom
                                                    display="block"
                                                >
                                                    Mô tả
                                                </Typography>
                                                <Typography
                                                    variant="body2"
                                                    color="text.secondary"
                                                    sx={{
                                                        mb: 1.5,
                                                        display: '-webkit-box',
                                                        WebkitLineClamp: 3,
                                                        WebkitBoxOrient: 'vertical',
                                                        overflow: 'hidden',
                                                        minHeight: '4.5rem',
                                                    }}
                                                >
                                                    {locale === 'vi' ? feature.descriptionVi : feature.description}
                                                </Typography>
                                            </Box>
                                        )}

                                        <Box
                                            display="flex"
                                            alignItems="center"
                                            gap={1}
                                            sx={{
                                                p: 1,
                                                bgcolor: alpha('#667eea', 0.05),
                                                borderRadius: 1,
                                            }}
                                        >
                                            <NumbersIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                                            <Typography variant="caption" color="text.secondary" fontWeight={500}>
                                                Thứ tự: <strong>{feature.displayOrder}</strong>
                                            </Typography>
                                        </Box>
                                    </Box>

                                    <Divider sx={{ my: 2 }} />

                                    <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 'auto' }}>
                                        <Tooltip title={feature.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}>
                                            <IconButton
                                                size="small"
                                                onClick={() => handleToggleStatus(feature)}
                                                sx={{
                                                    bgcolor: feature.isActive
                                                        ? alpha('#10b981', 0.1)
                                                        : alpha('#6b7280', 0.1),
                                                    color: feature.isActive ? '#10b981' : '#6b7280',
                                                    '&:hover': {
                                                        bgcolor: feature.isActive
                                                            ? alpha('#10b981', 0.2)
                                                            : alpha('#6b7280', 0.2),
                                                    },
                                                }}
                                            >
                                                {feature.isActive ? <VisibilityIcon /> : <VisibilityOffIcon />}
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Chỉnh sửa">
                                            <IconButton
                                                size="small"
                                                onClick={() => handleOpenDialog(feature)}
                                                sx={{
                                                    bgcolor: alpha('#667eea', 0.1),
                                                    color: '#667eea',
                                                    '&:hover': {
                                                        bgcolor: alpha('#667eea', 0.2),
                                                    },
                                                }}
                                            >
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Xóa">
                                            <IconButton
                                                size="small"
                                                onClick={() => setDeleteDialog(feature)}
                                                sx={{
                                                    bgcolor: alpha('#ef4444', 0.1),
                                                    color: '#ef4444',
                                                    '&:hover': {
                                                        bgcolor: alpha('#ef4444', 0.2),
                                                    },
                                                }}
                                            >
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}

            {/* Create/Edit Dialog */}
            <Dialog
                open={dialogOpen}
                onClose={handleCloseDialog}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: 'background.paper',
                        backgroundImage: 'none',
                        m: { xs: 1, sm: 2, md: 3 },
                        maxHeight: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 32px)' },
                        borderRadius: 3,
                    },
                }}
            >
                <DialogTitle sx={{ p: { xs: 2, sm: 2.5 }, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
                    {editingFeature ? 'Chỉnh sửa tính năng' : 'Thêm tính năng mới'}
                </DialogTitle>
                <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Stack spacing={{ xs: 2, sm: 3 }} sx={{ mt: 1 }}>
                        {/* Feature Type (ID) - Tự động sinh từ tên khi tạo, ẩn khỏi form */}
                        <TextField
                            fullWidth
                            label="Feature Type (ID)"
                            value={formData.featureType}
                            onChange={(e) => setFormData({ ...formData, featureType: e.target.value })}
                            required
                            sx={{ display: 'none' }}
                        />

                        <TextField
                            fullWidth
                            label="Tên (Tiếng Anh)"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                            sx={textFieldStyles}
                        />

                        <TextField
                            fullWidth
                            label="Tên (Tiếng Việt)"
                            value={formData.nameVi}
                            onChange={(e) => setFormData({ ...formData, nameVi: e.target.value })}
                            required
                            sx={textFieldStyles}
                        />

                        <TextField
                            fullWidth
                            label="Mô tả (Tiếng Anh)"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            multiline
                            rows={2}
                            sx={{ ...textFieldStyles, '& textarea': { fontSize: { xs: '0.85rem', sm: '1rem' } } }}
                        />

                        <TextField
                            fullWidth
                            label="Mô tả (Tiếng Việt)"
                            value={formData.descriptionVi}
                            onChange={(e) => setFormData({ ...formData, descriptionVi: e.target.value })}
                            multiline
                            rows={2}
                            sx={{ ...textFieldStyles, '& textarea': { fontSize: { xs: '0.85rem', sm: '1rem' } } }}
                        />

                        {/* Thành phần bên trong (tương tự Trend AI – Chọn có sẵn) - Chỉ 1 thành phần duy nhất */}
                        <Box>
                            <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
                                Thành phần bên trong
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                                Thành phần mặc định giống Trend AI. Admin có thể chỉnh sửa nhãn. ID tự động sinh và ẩn.
                            </Typography>
                            <Stack spacing={2}>
                                {(formData.internalComponents || []).slice(0, 1).map((comp, idx) => (
                                    <Paper
                                        key={idx}
                                        variant="outlined"
                                        sx={{
                                            p: 2,
                                            borderColor: 'divider',
                                            borderRadius: 2,
                                        }}
                                    >
                                        {/* ID tự động sinh, ẩn khỏi form */}
                                        <TextField
                                            fullWidth
                                            label="ID (value)"
                                            value={comp.value}
                                            onChange={() => { }} // Không cho chỉnh sửa
                                            sx={{ display: 'none' }}
                                        />
                                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-start' }}>
                                            <TextField
                                                size="small"
                                                label="Nhãn (Tiếng Việt)"
                                                value={comp.labelVi}
                                                onChange={(e) => {
                                                    const next = [...(formData.internalComponents || [])];
                                                    const newLabelVi = e.target.value;
                                                    // Tự động sinh value từ labelVi hoặc labelEn
                                                    const base = newLabelVi || next[idx].labelEn || '';
                                                    const autoValue = slugify(base) || 'default';
                                                    next[idx] = { ...next[idx], labelVi: newLabelVi, value: autoValue };
                                                    setFormData({ ...formData, internalComponents: next });
                                                }}
                                                placeholder="vd: Chọn có sẵn"
                                                sx={{ ...textFieldStyles, minWidth: 140, flex: '1 1 200px' }}
                                            />
                                            <TextField
                                                size="small"
                                                label="Nhãn (Tiếng Anh)"
                                                value={comp.labelEn}
                                                onChange={(e) => {
                                                    const next = [...(formData.internalComponents || [])];
                                                    const newLabelEn = e.target.value;
                                                    // Tự động sinh value từ labelVi hoặc labelEn
                                                    const base = next[idx].labelVi || newLabelEn || '';
                                                    const autoValue = slugify(base) || 'default';
                                                    next[idx] = { ...next[idx], labelEn: newLabelEn, value: autoValue };
                                                    setFormData({ ...formData, internalComponents: next });
                                                }}
                                                placeholder="vd: Available options"
                                                sx={{ ...textFieldStyles, minWidth: 140, flex: '1 1 200px' }}
                                            />
                                            <TextField
                                                size="small"
                                                label="Thứ tự"
                                                type="number"
                                                value={comp.order ?? 0}
                                                onChange={(e) => {
                                                    const next = [...(formData.internalComponents || [])];
                                                    next[idx] = { ...next[idx], order: parseInt(e.target.value, 10) || 0 };
                                                    setFormData({ ...formData, internalComponents: next });
                                                }}
                                                sx={{ ...textFieldStyles, width: 90 }}
                                            />
                                        </Box>
                                    </Paper>
                                ))}
                            </Stack>
                            {/* Ẩn nút "Thêm thành phần" - chỉ cho phép 1 thành phần */}
                        </Box>

                        {/* Icon Picker */}
                        <Box>
                            <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                Icon hiện tại:
                            </Typography>
                            <Box
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    p: 2,
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderRadius: 2,
                                    mb: 2,
                                }}
                            >
                                <Box
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        bgcolor: alpha(theme.palette.primary.main, 0.1),
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    {getIconComponent(formData.icon)}
                                </Box>
                                <Box flex={1}>
                                    <Typography variant="body2" fontWeight={600}>
                                        {formData.icon}
                                    </Typography>
                                </Box>
                                <Button
                                    variant="outlined"
                                    onClick={() => setIconPickerOpen(!iconPickerOpen)}
                                >
                                    {iconPickerOpen ? 'Ẩn danh sách icon' : 'Chọn icon'}
                                </Button>
                            </Box>

                            {iconPickerOpen && (
                                <Paper
                                    sx={{
                                        p: { xs: 1.5, sm: 2 },
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        borderRadius: 2,
                                        maxHeight: { xs: 200, sm: 300 },
                                        overflow: 'auto',
                                    }}
                                >
                                    <Typography variant="subtitle2" sx={{ mb: 2, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
                                        Chọn icon:
                                    </Typography>
                                    <Grid container spacing={{ xs: 1, sm: 2 }}>
                                        {ICON_NAMES.map((iconName) => {
                                            const IconComponent = AVAILABLE_ICONS[iconName];
                                            const isSelected = formData.icon === iconName;
                                            return (
                                                <Grid size={{ xs: 4, sm: 3, md: 2 }} key={iconName}>
                                                    <Box
                                                        onClick={() => setFormData({ ...formData, icon: iconName })}
                                                        sx={{
                                                            p: { xs: 1, sm: 2 },
                                                            border: '2px solid',
                                                            borderColor: isSelected ? theme.palette.primary.main : 'divider',
                                                            borderRadius: 2,
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            flexDirection: 'column',
                                                            alignItems: 'center',
                                                            gap: 0.5,
                                                            bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.1) : 'transparent',
                                                            transition: 'all 0.2s',
                                                            '&:hover': {
                                                                borderColor: theme.palette.primary.main,
                                                                bgcolor: alpha(theme.palette.primary.main, 0.05),
                                                            },
                                                        }}
                                                    >
                                                        <IconComponent className="w-5 h-5" />
                                                        <Typography variant="caption" textAlign="center" sx={{ fontSize: { xs: '0.6rem', sm: '0.75rem' } }}>
                                                            {iconName}
                                                        </Typography>
                                                    </Box>
                                                </Grid>
                                            );
                                        })}
                                    </Grid>
                                </Paper>
                            )}
                        </Box>

                        <Grid container spacing={2}>
                            <Grid size={{ xs: 6 }}>
                                <TextField
                                    fullWidth
                                    label="Thứ tự hiển thị"
                                    type="number"
                                    value={formData.displayOrder}
                                    onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 0 })}
                                    sx={textFieldStyles}
                                />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <FormControlLabel
                                    control={
                                        <Switch
                                            checked={formData.requiresReference}
                                            onChange={(e) => setFormData({ ...formData, requiresReference: e.target.checked })}
                                        />
                                    }
                                    label="Cần ảnh tham chiếu"
                                />
                            </Grid>
                        </Grid>

                        <FormControlLabel
                            control={
                                <Switch
                                    checked={formData.isActive}
                                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                />
                            }
                            label="Kích hoạt"
                        />
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, gap: 1 }}>
                    <Button onClick={handleCloseDialog} sx={{ borderRadius: 2 }}>Hủy</Button>
                    <Button
                        onClick={handleSave}
                        variant="contained"
                        disabled={saving}
                        startIcon={saving ? <CircularProgress size={16} /> : null}
                        sx={{ borderRadius: 2 }}
                    >
                        {saving ? 'Đang lưu...' : 'Lưu'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={!!deleteDialog}
                onClose={() => setDeleteDialog(null)}
                PaperProps={{ sx: { borderRadius: 3, m: { xs: 2, sm: 3 } } }}
            >
                <DialogTitle sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>Xác nhận xóa</DialogTitle>
                <DialogContent>
                    <Typography sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                        Bạn có chắc chắn muốn xóa tính năng "{deleteDialog ? (locale === 'vi' ? deleteDialog.nameVi : deleteDialog.name) : ''}"?
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, gap: 1 }}>
                    <Button onClick={() => setDeleteDialog(null)} sx={{ borderRadius: 2 }}>Hủy</Button>
                    <Button onClick={handleDelete} color="error" variant="contained" sx={{ borderRadius: 2 }}>
                        Xóa
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

