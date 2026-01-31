'use client';

import { useEffect, useState, useCallback } from 'react';
import { useTranslations } from 'next-intl';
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
    Paper,
    Tabs,
    Tab,
    Switch,
    Alert,
    Tooltip,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TablePagination,
    TableSortLabel,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Refresh as RefreshIcon,
    Visibility as VisibilityIcon,
    VisibilityOff as VisibilityOffIcon,
    CheckCircle as CheckIcon,
    Cancel as CancelIcon,
    Key as KeyIcon,
    HealthAndSafety as HealthIcon,
} from '@mui/icons-material';
import { adminService, ApiKeyItem, ApiKeysStatsResponse, CreateApiKeyData, UpdateApiKeyData } from '@/services/admin.service';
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

interface FormData {
    name: string;
    provider: 'gemini' | 'openai' | 'anthropic' | 'other';
    key: string;
    isEnabled: boolean;
    rateLimits: {
        requestsPerMinute: number;
        requestsPerDay: number;
    };
    pricingTier: 'free' | 'pay-as-you-go' | 'enterprise';
    notes?: string;
}

export default function ApiKeysPage() {
    const t = useTranslations('admin.apiKeys');
    const [keys, setKeys] = useState<ApiKeyItem[]>([]);
    const [stats, setStats] = useState<ApiKeysStatsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [provider, setProvider] = useState<'all' | 'gemini' | 'openai'>('all');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(25); // Increased default for better UX
    const [total, setTotal] = useState(0);
    const [sortBy, setSortBy] = useState<string>('createdAt');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteDialog, setDeleteDialog] = useState<ApiKeyItem | null>(null);
    const [detailDialog, setDetailDialog] = useState<ApiKeyItem | null>(null);
    const [editingKey, setEditingKey] = useState<ApiKeyItem | null>(null);
    const [showKey, setShowKey] = useState<Record<string, boolean>>({});
    const [saving, setSaving] = useState(false);

    const defaultFormData: FormData = {
        name: '',
        provider: 'gemini',
        key: '',
        isEnabled: true,
        rateLimits: { requestsPerMinute: 60, requestsPerDay: 1000 },
        pricingTier: 'free',
        notes: ''
    };

    const [formData, setFormData] = useState<FormData>(defaultFormData);

    const loadKeys = useCallback(async () => {
        try {
            setLoading(true);
            const [keysData, statsData] = await Promise.all([
                adminService.getApiKeysList({
                    page: page + 1, // Backend uses 1-based pagination
                    limit: rowsPerPage,
                    provider: provider !== 'all' ? provider : undefined,
                }),
                adminService.getApiKeysOverview(provider !== 'all' ? provider : undefined)
            ]);
            setKeys(keysData.apiKeys);
            setTotal(keysData.pagination.total);
            setStats(statsData);
        } catch (error) {
            console.error('Error loading API keys:', error);
            toast.error('Không thể tải danh sách API keys');
        } finally {
            setLoading(false);
        }
    }, [provider, page, rowsPerPage, sortBy, sortOrder]);

    useEffect(() => {
        loadKeys();
    }, [loadKeys]);

    const handleOpenDialog = (key?: ApiKeyItem) => {
        if (key) {
            setEditingKey(key);
            setFormData({
                name: key.name,
                provider: key.provider,
                key: '',
                isEnabled: key.isEnabled,
                rateLimits: key.rateLimits || { requestsPerMinute: 60, requestsPerDay: 1000 },
                pricingTier: key.pricingTier || 'free',
                notes: key.notes || ''
            });
        } else {
            setEditingKey(null);
            setFormData(defaultFormData);
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingKey(null);
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const rateLimitsWithDefaults = {
                ...formData.rateLimits,
                tokensPerMinute: 100000 // Default value, hidden from UI
            };
            if (editingKey) {
                const updateData: UpdateApiKeyData = {
                    name: formData.name,
                    isEnabled: formData.isEnabled,
                    rateLimits: rateLimitsWithDefaults,
                    pricingTier: formData.pricingTier,
                    notes: formData.notes
                };
                if (formData.key) updateData.key = formData.key;
                await adminService.updateApiKey(editingKey._id, updateData);
                toast.success('Cập nhật thành công');
            } else {
                const createData: CreateApiKeyData = {
                    name: formData.name,
                    key: formData.key,
                    provider: formData.provider,
                    rateLimits: rateLimitsWithDefaults,
                    pricingTier: formData.pricingTier,
                    notes: formData.notes
                };
                await adminService.createApiKey(createData);
                toast.success('Tạo API key thành công');
            }
            handleCloseDialog();
            loadKeys();
        } catch (error: any) {
            toast.error(error.message || 'Có lỗi xảy ra');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteDialog) return;
        try {
            await adminService.deleteApiKey(deleteDialog._id);
            toast.success('Xóa thành công');
            setDeleteDialog(null);
            loadKeys();
        } catch (error: any) {
            toast.error(error.message || 'Có lỗi xảy ra');
        }
    };

    const handleToggleStatus = async (key: ApiKeyItem) => {
        try {
            await adminService.toggleApiKeyStatus(key._id);
            toast.success(key.isEnabled ? 'Đã vô hiệu hóa' : 'Đã kích hoạt');
            loadKeys();
        } catch (error: any) {
            toast.error(error.message || 'Có lỗi xảy ra');
        }
    };

    const handleSort = (property: string) => {
        const isAsc = sortBy === property && sortOrder === 'asc';
        setSortOrder(isAsc ? 'desc' : 'asc');
        setSortBy(property);
        setPage(0);
    };

    const handleChangePage = (_: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const handleHealthCheck = async (key: ApiKeyItem) => {
        try {
            const result = await adminService.healthCheckApiKey(key._id);
            if (result.isHealthy) {
                toast.success(t('keyWorkingWell', { responseTime: result.responseTime ?? 0 }));
            } else {
                toast.error(t('keyError', { error: result.error ?? 'Unknown error' }));
            }
        } catch (error: any) {
            toast.error(error.message || t('cannotCheck'));
        }
    };

    const toggleShowKey = (keyId: string) => {
        setShowKey(prev => ({ ...prev, [keyId]: !prev[keyId] }));
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'success';
            case 'inactive': return 'default';
            case 'error': return 'error';
            case 'rate_limited': return 'warning';
            case 'expired': return 'error';
            default: return 'default';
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
                        onClick={loadKeys}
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
                        {t('addKey')}
                    </Button>
                </Box>
            </Box>

            {/* Stats */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                gap: 2,
                mb: 3
            }}>
                <StatCard icon={KeyIcon} label={t('totalKeys')} value={stats?.stats.total || 0} color="#3b82f6" />
                <StatCard
                    icon={CheckIcon}
                    label={t('activeKeys')}
                    value={stats?.stats.byStatus.active || 0}
                    color="#22c55e"
                />
                <StatCard
                    icon={CancelIcon}
                    label={t('inactiveKeys')}
                    value={stats?.stats.byStatus.inactive || 0}
                    color="#ef4444"
                />
            </Box>

            {/* Provider Filter */}
            <Tabs
                value={provider}
                onChange={(_, v) => setProvider(v)}
                sx={{
                    mb: 3,
                    '& .MuiTab-root': {
                        minWidth: { xs: 80, sm: 100 },
                        fontSize: { xs: '0.7rem', sm: '0.875rem' },
                        px: { xs: 1.5, sm: 2 },
                    }
                }}
                variant="scrollable"
                scrollButtons="auto"
            >
                <Tab value="all" label={t('allTab').toUpperCase()} />
                <Tab value="gemini" label="GEMINI" />
                <Tab value="openai" label="CHATGPT" />
            </Tabs>

            {/* Keys Table */}
            <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb' }}>
                <TableContainer sx={{
                    maxWidth: '100%',
                    overflowX: 'auto',
                    '&::-webkit-scrollbar': { height: 6 },
                    '&::-webkit-scrollbar-thumb': { bgcolor: '#d1d5db', borderRadius: 3 },
                    '&::-webkit-scrollbar-track': { bgcolor: '#f3f4f6' },
                }}>
                    <Table sx={{ minWidth: { xs: 600, md: 800 } }}>
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#f9fafb' }}>
                                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1.5, sm: 2 } }}>
                                    <TableSortLabel
                                        active={sortBy === 'name'}
                                        direction={sortBy === 'name' ? sortOrder : 'asc'}
                                        onClick={() => handleSort('name')}
                                    >
                                        {t('keyName')}
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1.5, sm: 2 } }}>
                                    <TableSortLabel
                                        active={sortBy === 'provider'}
                                        direction={sortBy === 'provider' ? sortOrder : 'asc'}
                                        onClick={() => handleSort('provider')}
                                    >
                                        {t('provider')}
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1.5, sm: 2 } }}>
                                    <TableSortLabel
                                        active={sortBy === 'isEnabled'}
                                        direction={sortBy === 'isEnabled' ? sortOrder : 'asc'}
                                        onClick={() => handleSort('isEnabled')}
                                    >
                                        {t('status')}
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1.5, sm: 2 } }}>API Key</TableCell>
                                <TableCell align="center" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1.5, sm: 2 } }}>{t('actions')}</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                                        <CircularProgress />
                                    </TableCell>
                                </TableRow>
                            ) : keys.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                                        <Alert severity="info">{t('noKeys')}</Alert>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                keys.map((key) => (
                                    <TableRow key={key._id} hover>
                                        <TableCell sx={{ py: { xs: 1.5, sm: 2 } }}>
                                            <Typography fontWeight={500} sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>{key.name}</Typography>
                                        </TableCell>
                                        <TableCell sx={{ py: { xs: 1.5, sm: 2 } }}>
                                            <Chip
                                                label={key.provider === 'gemini' ? 'Gemini' : 'ChatGPT'}
                                                size="small"
                                                color={key.provider === 'gemini' ? 'primary' : 'secondary'}
                                                variant="outlined"
                                                sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' }, height: { xs: 22, sm: 24 } }}
                                            />
                                        </TableCell>
                                        <TableCell sx={{ py: { xs: 1.5, sm: 2 } }}>
                                            <Chip
                                                icon={key.isEnabled ? <CheckIcon sx={{ fontSize: { xs: 12, sm: 14 } }} /> : <CancelIcon sx={{ fontSize: { xs: 12, sm: 14 } }} />}
                                                label={key.isEnabled ? t('statusActive') : t('statusInactive')}
                                                size="small"
                                                color={key.isEnabled ? 'success' : 'default'}
                                                variant="outlined"
                                                sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' }, height: { xs: 22, sm: 24 } }}
                                            />
                                        </TableCell>
                                        <TableCell sx={{ py: { xs: 1.5, sm: 2 } }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Typography variant="body2" fontFamily="monospace" color="text.secondary" sx={{ fontSize: { xs: '0.7rem', sm: '0.8rem' } }}>
                                                    {key.maskedKey}
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell sx={{ py: { xs: 1.5, sm: 2 } }}>
                                            <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center', flexWrap: 'wrap' }}>
                                                <Tooltip title={t('healthCheck')}>
                                                    <IconButton size="small" color="info" onClick={() => handleHealthCheck(key)}>
                                                        <HealthIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={t('view')}>
                                                    <IconButton size="small" onClick={() => setDetailDialog(key)}>
                                                        <VisibilityIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={t('edit')}>
                                                    <IconButton size="small" onClick={() => handleOpenDialog(key)}>
                                                        <EditIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={key.isEnabled ? t('deactivate') : t('activate')}>
                                                    <Switch
                                                        size="small"
                                                        checked={key.isEnabled}
                                                        onChange={() => handleToggleStatus(key)}
                                                    />
                                                </Tooltip>
                                                <Tooltip title={t('delete')}>
                                                    <IconButton size="small" color="error" onClick={() => setDeleteDialog(key)}>
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                {/* Pagination */}
                <TablePagination
                    component="div"
                    count={total}
                    page={page}
                    onPageChange={handleChangePage}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                    rowsPerPageOptions={[5, 10, 25, 50, 100]}
                    labelRowsPerPage={t('rowsPerPage')}
                    labelDisplayedRows={({ from, to, count }) =>
                        `${from}-${to} ${t('of')} ${count !== -1 ? count : `${t('moreThan')} ${to}`}`
                    }
                    sx={{
                        borderTop: '1px solid #e5e7eb',
                        '.MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows': {
                            margin: 0,
                            fontSize: { xs: '0.75rem', sm: '0.875rem' },
                        },
                        '.MuiTablePagination-toolbar': {
                            flexWrap: 'wrap',
                            justifyContent: { xs: 'center', sm: 'flex-end' },
                            p: { xs: 1, sm: 2 },
                        },
                    }}
                />
            </Card>

            {/* Create/Edit Dialog */}
            <Dialog
                open={dialogOpen}
                onClose={handleCloseDialog}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3, m: { xs: 1, sm: 2 } } }}
            >
                <DialogTitle sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' }, p: { xs: 2, sm: 2.5 } }}>
                    {editingKey ? t('editKey') : t('addKey')}
                </DialogTitle>
                <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                        <TextField
                            fullWidth
                            label={t('keyName')}
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder={t('keyNamePlaceholder')}
                        />
                        <FormControl fullWidth>
                            <InputLabel>{t('provider')}</InputLabel>
                            <Select
                                value={formData.provider}
                                label={t('provider')}
                                onChange={(e) => setFormData({ ...formData, provider: e.target.value as FormData['provider'] })}
                                disabled={!!editingKey}
                            >
                                <MenuItem value="gemini">Gemini</MenuItem>
                                <MenuItem value="openai">ChatGPT (OpenAI)</MenuItem>
                            </Select>
                        </FormControl>
                        <TextField
                            fullWidth
                            label={editingKey ? t('newKey') : t('apiKey')}
                            value={formData.key}
                            onChange={(e) => setFormData({ ...formData, key: e.target.value })}
                            placeholder={editingKey ? t('leaveBlank') : t('apiKeyPlaceholder')}
                            type="password"
                        />
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Typography>{t('active')}</Typography>
                            <Switch
                                checked={formData.isEnabled}
                                onChange={(e) => setFormData({ ...formData, isEnabled: e.target.checked })}
                            />
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, gap: 1 }}>
                    <Button onClick={handleCloseDialog} sx={{ borderRadius: 2 }}>{t('cancel')}</Button>
                    <Button
                        variant="contained"
                        onClick={handleSave}
                        disabled={saving || !formData.name || (!editingKey && !formData.key)}
                        sx={{ borderRadius: 2 }}
                    >
                        {saving ? <CircularProgress size={20} /> : t('save')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog
                open={!!deleteDialog}
                onClose={() => setDeleteDialog(null)}
                PaperProps={{ sx: { borderRadius: 3, m: { xs: 2, sm: 3 } } }}
            >
                <DialogTitle sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>{t('deleteKey')}</DialogTitle>
                <DialogContent>
                    <Typography sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>{t('confirmDelete')} <strong>{deleteDialog?.name}</strong>?</Typography>
                </DialogContent>
                <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, gap: 1 }}>
                    <Button onClick={() => setDeleteDialog(null)} sx={{ borderRadius: 2 }}>{t('cancel')}</Button>
                    <Button variant="contained" color="error" onClick={handleDelete} sx={{ borderRadius: 2 }}>{t('delete')}</Button>
                </DialogActions>
            </Dialog>

            {/* Detail Dialog */}
            <Dialog
                open={!!detailDialog}
                onClose={() => setDetailDialog(null)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3, m: { xs: 1, sm: 2 } } }}
            >
                <DialogTitle sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' }, p: { xs: 2, sm: 2.5 } }}>{t('keyDetails')}</DialogTitle>
                <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
                    {detailDialog && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                            <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('keyName')}</Typography>
                                <Typography fontWeight={600}>{detailDialog.name}</Typography>
                            </Paper>
                            <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('provider')}</Typography>
                                <Typography fontWeight={600}>{detailDialog.provider}</Typography>
                            </Paper>
                            <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('status')}</Typography>
                                <Typography fontWeight={600}>
                                    {detailDialog.isEnabled ? t('statusActive') : t('statusInactive')}
                                </Typography>
                            </Paper>
                            <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('healthStatus')}</Typography>
                                <Typography fontWeight={600}>{detailDialog.health?.isHealthy ? `✓ ${t('healthy')}` : `✗ ${t('unhealthy')}`}</Typography>
                            </Paper>
                            <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary">{t('createdAt')}</Typography>
                                <Typography fontWeight={600}>{new Date(detailDialog.createdAt).toLocaleString('vi-VN')}</Typography>
                            </Paper>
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
