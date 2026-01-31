'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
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
    Avatar,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableSortLabel,
    Switch,
    InputAdornment,
    Alert,
    Tooltip,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TablePagination,
    Checkbox,
} from '@mui/material';
import {
    Search as SearchIcon,
    Refresh as RefreshIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Visibility as VisibilityIcon,
    Add as AddIcon,
    Remove as RemoveIcon,
    CheckCircle as CheckIcon,
    Cancel as CancelIcon,
    AdminPanelSettings as AdminIcon,
    Person as PersonIcon,
    AccessTime as AccessTimeIcon,
    CardGiftcard as CardGiftcardIcon,
} from '@mui/icons-material';
import { adminService, AdminUser, UserDetail } from '@/services/admin.service';
import toast from 'react-hot-toast';

// Custom hook for debounced value
function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);

    return debouncedValue;
}

const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
};

// Common TextField styling for dialog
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

export default function UsersPage() {
    const t = useTranslations('admin.users');
    const locale = useLocale();
    const dateLocale = locale === 'vi' ? 'vi-VN' : 'en-US';
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0); // MUI TablePagination uses 0-based
    const [rowsPerPage, setRowsPerPage] = useState(25); // Increased default for better UX
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const debouncedSearch = useDebounce(search, 300); // Debounce search input
    const [sortBy, setSortBy] = useState<string>('createdAt');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [selectedUserDetail, setSelectedUserDetail] = useState<{
        user: AdminUser;
        usageHistory: any[];
        subscriptions: any[];
        activities: UserDetail['activities'];
    } | null>(null);
    const [editDialog, setEditDialog] = useState(false);
    const [deleteDialog, setDeleteDialog] = useState<AdminUser | null>(null);
    const [detailDialog, setDetailDialog] = useState(false);
    const [creditsDialog, setCreditsDialog] = useState<{ user: AdminUser; type: 'grant' | 'revoke' } | null>(null);
    const [creditsAmount, setCreditsAmount] = useState(0);
    const [creditType, setCreditType] = useState<'image' | 'chat'>('image');
    const [creditsReason, setCreditsReason] = useState('');
    const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
    const [editForm, setEditForm] = useState({ role: '', isActive: true });
    const [saving, setSaving] = useState(false);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [bulkCreditsDialog, setBulkCreditsDialog] = useState(false);
    const [createUserDialog, setCreateUserDialog] = useState(false);
    const [createUserForm, setCreateUserForm] = useState({
        email: '',
        password: '',
        role: 'user' as 'user' | 'admin',
        plan: 'free' as 'free' | 'basic' | 'pro' | 'premium' | 'enterprise',
        isAdmin: false,
        profile: {
            firstName: '',
            lastName: '',
        },
        initialImageCredits: 0,
        initialChatCredits: 0,
    });
    const [formTouched, setFormTouched] = useState({
        email: false,
        password: false,
    });
    const [formErrors, setFormErrors] = useState({
        email: '',
        password: '',
    });
    // Plans từ database
    const [availablePlans, setAvailablePlans] = useState<Array<{ slug: string; name: string }>>([]);
    // Extend plan dialog
    const [extendPlanDialog, setExtendPlanDialog] = useState<AdminUser | null>(null);
    const [extendDays, setExtendDays] = useState(30);
    const [extendReason, setExtendReason] = useState('');
    // Change plan dialog
    const [changePlanDialog, setChangePlanDialog] = useState<AdminUser | null>(null);
    const [newPlan, setNewPlan] = useState('');
    const [planDuration, setPlanDuration] = useState(30);
    const [changePlanReason, setChangePlanReason] = useState('');

    const loadUsers = useCallback(async () => {
        try {
            setLoading(true);
            const result = await adminService.getUsers({
                page: page + 1, // Backend uses 1-based pagination
                limit: rowsPerPage,
                search: debouncedSearch || undefined, // Use debounced search
                sortBy,
                sortOrder,
            });
            setUsers(result.users);
            setTotal(result.pagination.total);
        } catch (error) {
            console.error('Error loading users:', error);
            toast.error(t('loadError') || 'Cannot load users');
        } finally {
            setLoading(false);
        }
    }, [page, rowsPerPage, debouncedSearch, sortBy, sortOrder]); // Use debouncedSearch

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    // Load plans từ database
    useEffect(() => {
        const loadPlans = async () => {
            try {
                const result = await adminService.getPlans({ isActive: true });
                setAvailablePlans(result.plans.map((p: any) => ({ slug: p.slug, name: p.name })));
            } catch (error) {
                console.error('Error loading plans:', error);
                // Fallback to default plans nếu load thất bại
                setAvailablePlans([
                    { slug: 'free', name: 'Free' },
                    { slug: 'basic', name: 'Basic' },
                    { slug: 'pro', name: 'Pro' },
                    { slug: 'premium', name: 'Premium' },
                    { slug: 'enterprise', name: 'Enterprise' },
                ]);
            }
        };
        loadPlans();
    }, []);

    // Reset to first page when debounced search changes
    useEffect(() => {
        setPage(0);
    }, [debouncedSearch]);

    const handleSort = (property: string) => {
        const isAsc = sortBy === property && sortOrder === 'asc';
        setSortOrder(isAsc ? 'desc' : 'asc');
        setSortBy(property);
        setPage(0); // Reset to first page when sorting
    };

    const handleChangePage = (_: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const handleViewUser = async (user: AdminUser) => {
        try {
            const detail = await adminService.getUserDetail(user._id);
            setSelectedUserDetail(detail);
            setDetailDialog(true);
        } catch (error) {
            toast.error(t('loadError') || 'Cannot load user information');
        }
    };

    const handleEditUser = (user: AdminUser) => {
        setEditingUser(user);
        setEditForm({ role: user.role, isActive: user.isActive });
        setEditDialog(true);
    };

    const handleSaveEdit = async () => {
        if (!editingUser) return;
        try {
            setSaving(true);
            await adminService.updateUser(editingUser._id, editForm);
            toast.success(t('updateSuccess') || t('common.updateSuccess'));
            setEditDialog(false);
            loadUsers();
        } catch (error: any) {
            toast.error(error.message || t('common.error'));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteDialog) return;
        try {
            await adminService.deleteUser(deleteDialog._id);
            toast.success(t('deleteSuccess') || t('common.deleteSuccess'));
            setDeleteDialog(null);
            loadUsers();
        } catch (error: any) {
            toast.error(error.message || t('common.error'));
        }
    };

    const handleCredits = async () => {
        if (!creditsDialog) return;
        try {
            setSaving(true);
            if (creditsDialog.type === 'grant') {
                if (creditType === 'image') {
                    await adminService.grantImageCredits(creditsDialog.user._id, creditsAmount, creditsReason);
                } else {
                    await adminService.grantChatCredits(creditsDialog.user._id, creditsAmount, creditsReason);
                }
                toast.success(t('grantSuccessMessage', {
                    amount: creditsAmount,
                    email: creditsDialog.user.email,
                    total: creditsAmount
                }) || 'Credits granted successfully');
            } else {
                await adminService.revokeCredits(creditsDialog.user._id, creditsAmount, creditType, creditsReason);
                toast.success(t('revokeSuccess') || 'Credits revoked successfully');
            }
            setCreditsDialog(null);
            setCreditsAmount(0);
            setCreditsReason('');
            loadUsers();
        } catch (error: any) {
            toast.error(error.message || t('common.error'));
        } finally {
            setSaving(false);
        }
    };

    const handleBulkCredits = async () => {
        if (selectedUserIds.length === 0) return;
        try {
            setSaving(true);
            const result = await adminService.bulkGrantCredits(selectedUserIds, creditsAmount, creditType, creditsReason);
            toast.success(t('bulkGrantSuccess', {
                success: result.success.length,
                total: selectedUserIds.length
            }) || `Granted credits to ${result.success.length}/${selectedUserIds.length} users`);
            setBulkCreditsDialog(false);
            setCreditsAmount(0);
            setCreditsReason('');
            setSelectedUserIds([]);
            loadUsers();
        } catch (error: any) {
            toast.error(error.message || t('common.error'));
        } finally {
            setSaving(false);
        }
    };

    const handleExtendPlan = async () => {
        if (!extendPlanDialog || extendDays <= 0) return;

        try {
            setSaving(true);
            const result = await adminService.extendPlanDuration(
                extendPlanDialog._id,
                extendDays,
                extendReason
            );
            toast.success(
                t('extendPlanSuccess', {
                    days: result.daysAdded,
                    date: new Date(result.newExpiresAt).toLocaleDateString(dateLocale)
                }) || `Đã gia hạn ${result.daysAdded} ngày. Hết hạn: ${new Date(result.newExpiresAt).toLocaleDateString(dateLocale)}`
            );
            setExtendPlanDialog(null);
            setExtendDays(30);
            setExtendReason('');
            loadUsers();
        } catch (error: any) {
            toast.error(error.message || 'Lỗi khi gia hạn gói');
        } finally {
            setSaving(false);
        }
    };

    const handleChangePlan = async () => {
        if (!changePlanDialog || !newPlan) return;

        try {
            setSaving(true);
            const result = await adminService.changePlan(
                changePlanDialog._id,
                newPlan,
                planDuration,
                changePlanReason
            );
            toast.success(
                t('changePlanSuccess', {
                    oldPlan: result.oldPlan,
                    newPlan: result.newPlan,
                    days: result.durationDays
                }) || `Đã chuyển từ gói ${result.oldPlan} sang ${result.newPlan} (${result.durationDays} ngày)`
            );
            setChangePlanDialog(null);
            setNewPlan('');
            setPlanDuration(30);
            setChangePlanReason('');
            loadUsers();
        } catch (error: any) {
            toast.error(error.message || 'Lỗi khi thay đổi gói');
        } finally {
            setSaving(false);
        }
    };

    const toggleSelectUser = (userId: string) => {
        setSelectedUserIds(prev =>
            prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
        );
    };

    const toggleSelectAll = () => {
        if (selectedUserIds.length === users.length) {
            setSelectedUserIds([]);
        } else {
            setSelectedUserIds(users.map(u => u._id));
        }
    };

    const validateEmail = (email: string): string => {
        if (!email || email.trim() === '') {
            return t('emailRequired') || 'Email is required';
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            return t('emailInvalid') || 'Invalid email';
        }
        return '';
    };

    const validatePassword = (password: string): string => {
        // Password là optional, nhưng nếu có nhập thì phải ít nhất 8 ký tự
        if (password && password.length > 0 && password.length < 8) {
            return t('passwordMinLength') || 'Mật khẩu phải có ít nhất 8 ký tự';
        }
        return '';
    };

    const handleCreateUser = async () => {
        // Validate form
        const emailError = validateEmail(createUserForm.email);
        const passwordError = validatePassword(createUserForm.password);
        setFormErrors({ email: emailError, password: passwordError });
        setFormTouched({ email: true, password: true });

        if (emailError || passwordError) {
            return;
        }

        try {
            setSaving(true);
            const result = await adminService.createUser({
                email: createUserForm.email.trim(),
                password: createUserForm.password || undefined,
                role: createUserForm.role,
                plan: createUserForm.plan,
                isAdmin: createUserForm.role === 'admin', // Tự động set isAdmin dựa trên role
                profile: {
                    firstName: createUserForm.profile.firstName || undefined,
                    lastName: createUserForm.profile.lastName || undefined,
                },
                initialImageCredits: createUserForm.initialImageCredits > 0 ? createUserForm.initialImageCredits : undefined,
                initialChatCredits: createUserForm.initialChatCredits > 0 ? createUserForm.initialChatCredits : undefined,
            });

            toast.success(result.tempPassword
                ? t('createUserSuccessWithPassword', { tempPassword: result.tempPassword })
                : t('createUserSuccess'));
            setCreateUserDialog(false);
            setCreateUserForm({
                email: '',
                password: '',
                role: 'user',
                plan: 'free',
                isAdmin: false,
                profile: {
                    firstName: '',
                    lastName: '',
                },
                initialImageCredits: 0,
                initialChatCredits: 0,
            });
            setFormTouched({ email: false, password: false });
            setFormErrors({ email: '', password: '' });
            loadUsers();
        } catch (error: any) {
            toast.error(error.message || t('createUserError') || 'Error creating account');
        } finally {
            setSaving(false);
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
                        variant="contained"
                        color="primary"
                        startIcon={<AddIcon />}
                        onClick={() => setCreateUserDialog(true)}
                        sx={{ borderRadius: 2, textTransform: 'none', flex: { xs: 1, sm: 'none' } }}
                    >
                        {t('addUser')}
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={<RefreshIcon />}
                        onClick={loadUsers}
                        disabled={loading}
                        sx={{ borderRadius: 2, textTransform: 'none', flex: { xs: 1, sm: 'none' } }}
                    >
                        {t('refresh')}
                    </Button>
                    {selectedUserIds.length > 0 && (
                        <Button
                            variant="contained"
                            color="success"
                            startIcon={<AddIcon />}
                            onClick={() => setBulkCreditsDialog(true)}
                            sx={{ borderRadius: 2, textTransform: 'none', width: { xs: '100%', sm: 'auto' } }}
                        >
                            {t('bulkGrant')} ({selectedUserIds.length})
                        </Button>
                    )}
                </Box>
            </Box>

            {/* Stats */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                gap: 2,
                mb: 3
            }}>
                <StatCard icon={PersonIcon} label={t('totalUsers')} value={total} color="#3b82f6" />
                <StatCard icon={CheckIcon} label={t('activeUsers')} value={users.filter(u => u.isActive).length} color="#22c55e" />
                <StatCard icon={AdminIcon} label={t('adminUsers')} value={users.filter(u => u.role === 'admin').length} color="#f59e0b" />
            </Box>

            {/* Search */}
            <TextField
                fullWidth
                placeholder={t('searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <SearchIcon color="action" />
                        </InputAdornment>
                    ),
                }}
                sx={{ mb: 3 }}
            />

            {/* Users Table */}
            <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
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
                    <Table sx={{ minWidth: { xs: 700, md: 900 } }}>
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#f9fafb' }}>
                                <TableCell padding="checkbox" sx={{ width: 40 }}>
                                    <Checkbox
                                        checked={selectedUserIds.length === users.length && users.length > 0}
                                        onChange={toggleSelectAll}
                                        indeterminate={selectedUserIds.length > 0 && selectedUserIds.length < users.length}
                                        size="small"
                                    />
                                </TableCell>
                                <TableCell sx={{ minWidth: { xs: 180, sm: 220, md: 250 } }}>
                                    <TableSortLabel
                                        active={sortBy === 'email'}
                                        direction={sortBy === 'email' ? sortOrder : 'asc'}
                                        onClick={() => handleSort('email')}
                                    >
                                        {t('user')}
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell sx={{ minWidth: 100, display: { xs: 'none', sm: 'table-cell' } }}>
                                    <TableSortLabel
                                        active={sortBy === 'role'}
                                        direction={sortBy === 'role' ? sortOrder : 'asc'}
                                        onClick={() => handleSort('role')}
                                    >
                                        {t('role')}
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell sx={{ minWidth: 100 }}>
                                    <TableSortLabel
                                        active={sortBy === 'isActive'}
                                        direction={sortBy === 'isActive' ? sortOrder : 'asc'}
                                        onClick={() => handleSort('isActive')}
                                    >
                                        {t('status')}
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell sx={{ minWidth: 80, display: { xs: 'none', md: 'table-cell' } }}>
                                    <TableSortLabel
                                        active={sortBy === 'plan'}
                                        direction={sortBy === 'plan' ? sortOrder : 'asc'}
                                        onClick={() => handleSort('plan')}
                                    >
                                        {t('plan')}
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell sx={{ minWidth: 100, display: { xs: 'none', lg: 'table-cell' } }}>
                                    <TableSortLabel
                                        active={sortBy === 'createdAt'}
                                        direction={sortBy === 'createdAt' ? sortOrder : 'asc'}
                                        onClick={() => handleSort('createdAt')}
                                    >
                                        {t('createdAt')}
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell sx={{ minWidth: 120, textAlign: 'center' }}>{t('actions')}</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                                        <CircularProgress />
                                    </TableCell>
                                </TableRow>
                            ) : users.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                                        <Alert severity="info">{t('noUsers')}</Alert>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                users.map((user) => (
                                    <TableRow key={user._id} hover selected={selectedUserIds.includes(user._id)}>
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                checked={selectedUserIds.includes(user._id)}
                                                onChange={() => toggleSelectUser(user._id)}
                                                size="small"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
                                                <Avatar sx={{
                                                    bgcolor: '#dbeafe',
                                                    color: '#2563eb',
                                                    width: { xs: 32, sm: 40 },
                                                    height: { xs: 32, sm: 40 },
                                                    fontSize: { xs: '0.875rem', sm: '1rem' }
                                                }}>
                                                    {user.email.charAt(0).toUpperCase()}
                                                </Avatar>
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography fontWeight={500} sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }} noWrap>{user.email}</Typography>
                                                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                                                        {user.profile?.firstName} {user.profile?.lastName}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                                            <Chip
                                                icon={user.role === 'admin' ? <AdminIcon sx={{ fontSize: 14 }} /> : <PersonIcon sx={{ fontSize: 14 }} />}
                                                label={user.role === 'admin' ? t('roleAdmin') : t('roleUser')}
                                                size="small"
                                                color={user.role === 'admin' ? 'warning' : 'default'}
                                                variant="outlined"
                                                sx={{ fontSize: '0.75rem' }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                icon={user.isActive ? <CheckIcon sx={{ fontSize: 14 }} /> : <CancelIcon sx={{ fontSize: 14 }} />}
                                                label={user.isActive ? t('active') : t('inactive')}
                                                size="small"
                                                color={user.isActive ? 'success' : 'error'}
                                                variant="outlined"
                                                sx={{ fontSize: '0.75rem' }}
                                            />
                                        </TableCell>
                                        <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                                            <Chip label={t(`plan${user.plan.charAt(0).toUpperCase()}${user.plan.slice(1).toLowerCase()}`)} size="small" variant="outlined" sx={{ fontSize: '0.75rem' }} />
                                        </TableCell>
                                        <TableCell sx={{ display: { xs: 'none', lg: 'table-cell' } }}>
                                            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                                                {new Date(user.createdAt).toLocaleDateString(dateLocale)}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Box sx={{
                                                display: 'flex',
                                                gap: { xs: 0, sm: 0.5 },
                                                justifyContent: 'center',
                                                flexWrap: { xs: 'wrap', sm: 'nowrap' }
                                            }}>
                                                <Tooltip title={t('view')}>
                                                    <IconButton size="small" onClick={() => handleViewUser(user)} sx={{ p: { xs: 0.5, sm: 1 } }}>
                                                        <VisibilityIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={t('edit')}>
                                                    <IconButton size="small" onClick={() => handleEditUser(user)} sx={{ p: { xs: 0.5, sm: 1 } }}>
                                                        <EditIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={t('grantCredits')}>
                                                    <IconButton size="small" color="success" onClick={() => setCreditsDialog({ user, type: 'grant' })} sx={{ p: { xs: 0.5, sm: 1 } }}>
                                                        <AddIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={t('revokeCredits')}>
                                                    <IconButton size="small" color="warning" onClick={() => setCreditsDialog({ user, type: 'revoke' })} sx={{ p: { xs: 0.5, sm: 1 } }}>
                                                        <RemoveIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={t('extendPlan') || 'Gia hạn gói'}>
                                                    <IconButton size="small" color="info" onClick={() => setExtendPlanDialog(user)} sx={{ p: { xs: 0.5, sm: 1 }, display: { xs: 'none', md: 'inline-flex' } }}>
                                                        <AccessTimeIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={t('changePlan') || 'Cấp gói dịch vụ'}>
                                                    <IconButton size="small" color="secondary" onClick={() => {
                                                        setChangePlanDialog(user);
                                                        setNewPlan(user.plan);
                                                    }} sx={{ p: { xs: 0.5, sm: 1 }, display: { xs: 'none', md: 'inline-flex' } }}>
                                                        <CardGiftcardIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={t('delete')}>
                                                    <IconButton size="small" color="error" onClick={() => setDeleteDialog(user)} sx={{ p: { xs: 0.5, sm: 1 } }}>
                                                        <DeleteIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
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
                    rowsPerPageOptions={[10, 25, 50, 100]}
                    labelRowsPerPage={t('rowsPerPage')}
                    labelDisplayedRows={({ from, to, count }) =>
                        `${from}-${to} ${t('of')} ${count !== -1 ? count : `${t('moreThan')} ${to}`}`
                    }
                    sx={{
                        borderTop: '1px solid #e5e7eb',
                        '.MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows': {
                            margin: 0,
                        },
                    }}
                />
            </Card>

            {/* Edit Dialog */}
            <Dialog
                open={editDialog}
                onClose={() => setEditDialog(false)}
                fullWidth
                maxWidth="xs"
                PaperProps={{ sx: { m: { xs: 1, sm: 2 }, width: { xs: 'calc(100% - 16px)', sm: 'auto' } } }}
            >
                <DialogTitle sx={{ pb: 1 }}>{t('editUser')}</DialogTitle>
                <DialogContent sx={{ minWidth: { xs: 'auto', sm: 350 } }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                        <FormControl fullWidth>
                            <InputLabel>{t('role')}</InputLabel>
                            <Select
                                value={editForm.role}
                                label={t('role')}
                                onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                            >
                                <MenuItem value="user">{t('roleUser')}</MenuItem>
                                <MenuItem value="admin">{t('roleAdmin')}</MenuItem>
                            </Select>
                        </FormControl>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Typography>{t('active')}</Typography>
                            <Switch
                                checked={editForm.isActive}
                                onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                            />
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditDialog(false)}>{t('cancel')}</Button>
                    <Button variant="contained" onClick={handleSaveEdit} disabled={saving}>
                        {saving ? <CircularProgress size={20} /> : t('save')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
                <DialogTitle>{t('deleteUser')}</DialogTitle>
                <DialogContent>
                    <Typography>{t('confirmDelete')} <strong>{deleteDialog?.email}</strong>?</Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialog(null)}>{t('cancel')}</Button>
                    <Button variant="contained" color="error" onClick={handleDelete}>{t('delete')}</Button>
                </DialogActions>
            </Dialog>

            {/* Detail Dialog */}
            <Dialog
                open={detailDialog}
                onClose={() => setDetailDialog(false)}
                maxWidth="md"
                fullWidth
                PaperProps={{ sx: { m: { xs: 1, sm: 2 }, maxHeight: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 64px)' } } }}
            >
                <DialogTitle sx={{ pb: 1 }}>{t('userDetails')}</DialogTitle>
                <DialogContent>
                    {selectedUserDetail && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, sm: 3 }, mt: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                                <Avatar sx={{ width: { xs: 48, sm: 64 }, height: { xs: 48, sm: 64 }, bgcolor: '#dbeafe', color: '#2563eb', fontSize: { xs: 18, sm: 24 } }}>
                                    {selectedUserDetail.user.email.charAt(0).toUpperCase()}
                                </Avatar>
                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                    <Typography variant="h6" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' }, wordBreak: 'break-word' }}>{selectedUserDetail.user.email}</Typography>
                                    <Typography color="text.secondary">
                                        {selectedUserDetail.user.profile?.firstName} {selectedUserDetail.user.profile?.lastName}
                                    </Typography>
                                </Box>
                            </Box>
                            <Box sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' },
                                gap: 2
                            }}>
                                <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                    <Typography variant="caption" color="text.secondary">{t('roleLabel')}</Typography>
                                    <Typography fontWeight={600} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>{selectedUserDetail.user.role}</Typography>
                                </Paper>
                                <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                    <Typography variant="caption" color="text.secondary">{t('statusLabel')}</Typography>
                                    <Typography fontWeight={600} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>{selectedUserDetail.user.isActive ? t('statusActive') : t('statusInactive')}</Typography>
                                </Paper>
                                <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                    <Typography variant="caption" color="text.secondary">{t('planLabel')}</Typography>
                                    <Typography fontWeight={600} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>{selectedUserDetail.user.plan}</Typography>
                                </Paper>
                                <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                    <Typography variant="caption" color="text.secondary">{t('chatSessionsLabel')}</Typography>
                                    <Typography fontWeight={600} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>{selectedUserDetail.activities?.chatSessions || 0}</Typography>
                                </Paper>
                                <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                    <Typography variant="caption" color="text.secondary">{t('imagesLabel')}</Typography>
                                    <Typography fontWeight={600} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>{selectedUserDetail.activities?.images || 0}</Typography>
                                </Paper>
                                <Paper sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
                                    <Typography variant="caption" color="text.secondary">{t('createdAtDetailLabel')}</Typography>
                                    <Typography fontWeight={600} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>{new Date(selectedUserDetail.user.createdAt).toLocaleDateString(dateLocale)}</Typography>
                                </Paper>
                            </Box>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDetailDialog(false)}>{t('close')}</Button>
                </DialogActions>
            </Dialog>

            {/* Credits Dialog */}
            <Dialog
                open={!!creditsDialog}
                onClose={() => setCreditsDialog(null)}
                fullWidth
                maxWidth="xs"
                PaperProps={{ sx: { m: { xs: 1, sm: 2 }, width: { xs: 'calc(100% - 16px)', sm: 'auto' } } }}
            >
                <DialogTitle sx={{ pb: 1, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                    {creditsDialog?.type === 'grant' ? t('grantCredits') : t('revokeCredits')} - {creditsDialog?.user.email}
                </DialogTitle>
                <DialogContent sx={{ minWidth: { xs: 'auto', sm: 350 } }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                        <FormControl fullWidth>
                            <InputLabel>{t('creditType')}</InputLabel>
                            <Select
                                value={creditType}
                                label={t('creditType')}
                                onChange={(e) => setCreditType(e.target.value as 'image' | 'chat')}
                            >
                                <MenuItem value="image">{t('imageCredits')}</MenuItem>
                                <MenuItem value="chat">{t('chatCredits')}</MenuItem>
                            </Select>
                        </FormControl>
                        <TextField
                            type="number"
                            fullWidth
                            label={t('amount')}
                            value={creditsAmount}
                            onChange={(e) => setCreditsAmount(parseInt(e.target.value) || 0)}
                        />
                        <TextField
                            fullWidth
                            label={t('reason')}
                            value={creditsReason}
                            onChange={(e) => setCreditsReason(e.target.value)}
                            multiline
                            rows={2}
                        />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreditsDialog(null)}>{t('cancel')}</Button>
                    <Button
                        variant="contained"
                        color={creditsDialog?.type === 'grant' ? 'success' : 'warning'}
                        onClick={handleCredits}
                        disabled={saving || creditsAmount <= 0}
                    >
                        {saving ? <CircularProgress size={20} /> : (creditsDialog?.type === 'grant' ? t('grant') : t('revoke'))}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Bulk Credits Dialog */}
            <Dialog
                open={bulkCreditsDialog}
                onClose={() => setBulkCreditsDialog(false)}
                fullWidth
                maxWidth="xs"
                PaperProps={{ sx: { m: { xs: 1, sm: 2 }, width: { xs: 'calc(100% - 16px)', sm: 'auto' } } }}
            >
                <DialogTitle sx={{ pb: 1 }}>{t('bulkGrantCredits')} ({selectedUserIds.length} users)</DialogTitle>
                <DialogContent sx={{ minWidth: { xs: 'auto', sm: 350 } }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                        <FormControl fullWidth>
                            <InputLabel>{t('creditType')}</InputLabel>
                            <Select
                                value={creditType}
                                label={t('creditType')}
                                onChange={(e) => setCreditType(e.target.value as 'image' | 'chat')}
                            >
                                <MenuItem value="image">{t('imageCredits')}</MenuItem>
                                <MenuItem value="chat">{t('chatCredits')}</MenuItem>
                            </Select>
                        </FormControl>
                        <TextField
                            type="number"
                            fullWidth
                            label={t('amount')}
                            value={creditsAmount}
                            onChange={(e) => setCreditsAmount(parseInt(e.target.value) || 0)}
                        />
                        <TextField
                            fullWidth
                            label={t('reason')}
                            value={creditsReason}
                            onChange={(e) => setCreditsReason(e.target.value)}
                            multiline
                            rows={2}
                        />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setBulkCreditsDialog(false)}>{t('cancel')}</Button>
                    <Button
                        variant="contained"
                        color="success"
                        onClick={handleBulkCredits}
                        disabled={saving || creditsAmount <= 0}
                    >
                        {saving ? <CircularProgress size={20} /> : t('grant')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Create User Dialog */}
            <Dialog
                open={createUserDialog}
                onClose={() => {
                    setCreateUserDialog(false);
                    setCreateUserForm({
                        email: '',
                        password: '',
                        role: 'user',
                        plan: 'free',
                        isAdmin: false,
                        profile: {
                            firstName: '',
                            lastName: '',
                        },
                        initialImageCredits: 0,
                        initialChatCredits: 0,
                    });
                    setFormTouched({ email: false, password: false });
                    setFormErrors({ email: '', password: '' });
                }}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: 'background.paper',
                        borderRadius: 3,
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
                    }
                }}
            >
                <DialogTitle sx={{
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    fontWeight: 600,
                    pb: 2,
                    borderBottom: '1px solid',
                    borderColor: 'divider'
                }}>
                    {t('createUserTitle')}
                </DialogTitle>
                <DialogContent sx={{
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    pt: 3
                }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                        <TextField
                            fullWidth
                            label={t('emailRequired')}
                            type="email"
                            value={createUserForm.email}
                            onChange={(e) => {
                                const value = e.target.value;
                                setCreateUserForm({ ...createUserForm, email: value });
                                // Clear error when user starts typing
                                if (formTouched.email && formErrors.email) {
                                    const error = validateEmail(value);
                                    setFormErrors({ ...formErrors, email: error });
                                }
                            }}
                            onBlur={() => {
                                setFormTouched({ ...formTouched, email: true });
                                setFormErrors({ ...formErrors, email: validateEmail(createUserForm.email) });
                            }}
                            required
                            error={formTouched.email && !!formErrors.email}
                            helperText={formTouched.email ? formErrors.email : ''}
                            autoFocus
                            sx={textFieldStyles}
                        />
                        <TextField
                            fullWidth
                            label={t('passwordOptional')}
                            type="password"
                            value={createUserForm.password}
                            onChange={(e) => {
                                const value = e.target.value;
                                setCreateUserForm({ ...createUserForm, password: value });
                                if (formTouched.password) {
                                    setFormErrors({ ...formErrors, password: validatePassword(value) });
                                }
                            }}
                            onBlur={() => {
                                setFormTouched({ ...formTouched, password: true });
                                setFormErrors({ ...formErrors, password: validatePassword(createUserForm.password) });
                            }}
                            error={formTouched.password && !!formErrors.password}
                            helperText={formTouched.password && formErrors.password ? formErrors.password : (t('passwordHelper') + ' (tối thiểu 8 ký tự)')}
                            inputProps={{ minLength: 8 }}
                            sx={textFieldStyles}
                        />
                        <Box sx={{ display: 'flex', gap: 2 }}>
                            <FormControl fullWidth>
                                <InputLabel sx={{ color: 'text.secondary' }}>{t('roleLabel')}</InputLabel>
                                <Select
                                    value={createUserForm.role}
                                    label={t('roleLabel')}
                                    onChange={(e) => {
                                        const newRole = e.target.value as 'user' | 'admin';
                                        setCreateUserForm({
                                            ...createUserForm,
                                            role: newRole,
                                            // Tự động set isAdmin khi chọn role admin
                                            isAdmin: newRole === 'admin'
                                        });
                                    }}
                                    sx={{
                                        bgcolor: 'background.paper',
                                        color: 'text.primary',
                                        '& .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'divider',
                                        },
                                        '&:hover .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'primary.main',
                                        },
                                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'primary.main',
                                        },
                                    }}
                                    MenuProps={{
                                        PaperProps: {
                                            sx: {
                                                bgcolor: 'background.paper',
                                                color: 'text.primary',
                                                '& .MuiMenuItem-root': {
                                                    color: 'text.primary',
                                                    '&:hover': {
                                                        bgcolor: 'action.hover',
                                                    },
                                                    '&.Mui-selected': {
                                                        bgcolor: 'primary.main',
                                                        color: 'primary.contrastText',
                                                        '&:hover': {
                                                            bgcolor: 'primary.dark',
                                                        },
                                                    },
                                                },
                                            },
                                        },
                                    }}
                                >
                                    <MenuItem value="user">{t('roleUser') || 'Người dùng'}</MenuItem>
                                    <MenuItem value="admin">{t('roleAdmin')}</MenuItem>
                                </Select>
                            </FormControl>
                            <FormControl fullWidth>
                                <InputLabel sx={{ color: 'text.secondary' }}>{t('planLabel')}</InputLabel>
                                <Select
                                    value={createUserForm.plan}
                                    label={t('planLabel')}
                                    onChange={(e) => setCreateUserForm({ ...createUserForm, plan: e.target.value as any })}
                                    sx={{
                                        bgcolor: 'background.paper',
                                        color: 'text.primary',
                                        '& .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'divider',
                                        },
                                        '&:hover .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'primary.main',
                                        },
                                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'primary.main',
                                        },
                                    }}
                                    MenuProps={{
                                        PaperProps: {
                                            sx: {
                                                bgcolor: 'background.paper',
                                                color: 'text.primary',
                                                '& .MuiMenuItem-root': {
                                                    color: 'text.primary',
                                                    '&:hover': {
                                                        bgcolor: 'action.hover',
                                                    },
                                                    '&.Mui-selected': {
                                                        bgcolor: 'primary.main',
                                                        color: 'primary.contrastText',
                                                        '&:hover': {
                                                            bgcolor: 'primary.dark',
                                                        },
                                                    },
                                                },
                                            },
                                        },
                                    }}
                                >
                                    {availablePlans.map((plan) => (
                                        <MenuItem key={plan.slug} value={plan.slug}>{plan.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 2 }}>
                            <TextField
                                fullWidth
                                label={t('firstName')}
                                value={createUserForm.profile.firstName}
                                onChange={(e) => setCreateUserForm({
                                    ...createUserForm,
                                    profile: { ...createUserForm.profile, firstName: e.target.value }
                                })}
                                sx={textFieldStyles}
                            />
                            <TextField
                                fullWidth
                                label={t('lastName')}
                                value={createUserForm.profile.lastName}
                                onChange={(e) => setCreateUserForm({
                                    ...createUserForm,
                                    profile: { ...createUserForm.profile, lastName: e.target.value }
                                })}
                                sx={textFieldStyles}
                            />
                        </Box>
                        <Box sx={{ display: 'flex', gap: 2 }}>
                            <TextField
                                fullWidth
                                type="number"
                                label={t('initialImageCredits')}
                                value={createUserForm.initialImageCredits}
                                onChange={(e) => setCreateUserForm({
                                    ...createUserForm,
                                    initialImageCredits: parseInt(e.target.value) || 0
                                })}
                                inputProps={{ min: 0 }}
                                sx={textFieldStyles}
                            />
                            <TextField
                                fullWidth
                                type="number"
                                label={t('initialChatCredits')}
                                value={createUserForm.initialChatCredits}
                                onChange={(e) => setCreateUserForm({
                                    ...createUserForm,
                                    initialChatCredits: parseInt(e.target.value) || 0
                                })}
                                inputProps={{ min: 0 }}
                                sx={textFieldStyles}
                            />
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions sx={{
                    bgcolor: 'background.paper',
                    px: 3,
                    py: 2,
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    gap: 1
                }}>
                    <Button
                        onClick={() => setCreateUserDialog(false)}
                        sx={{ textTransform: 'none', borderRadius: 2 }}
                    >
                        {t('cancel')}
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleCreateUser}
                        disabled={saving || !createUserForm.email.trim() || !!formErrors.email}
                        sx={{
                            textTransform: 'none',
                            borderRadius: 2,
                            px: 3,
                            minWidth: 120
                        }}
                    >
                        {saving ? <CircularProgress size={20} color="inherit" /> : t('createUser')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Extend Plan Dialog */}
            <Dialog
                open={!!extendPlanDialog}
                onClose={() => {
                    setExtendPlanDialog(null);
                    setExtendDays(30);
                    setExtendReason('');
                }}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: 'background.paper',
                        borderRadius: 3,
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
                    }
                }}
            >
                <DialogTitle sx={{
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    fontWeight: 600,
                    pb: 2,
                    borderBottom: '1px solid',
                    borderColor: 'divider'
                }}>
                    {t('extendPlanTitle') || 'Gia hạn gói dịch vụ'}
                </DialogTitle>
                <DialogContent sx={{
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    pt: 3
                }}>
                    {extendPlanDialog && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                            <Alert severity="info" sx={{ mb: 1 }}>
                                {t('extendPlanInfo', { email: extendPlanDialog.email, plan: extendPlanDialog.plan }) ||
                                    `Gia hạn thời gian cho user ${extendPlanDialog.email} - Gói hiện tại: ${extendPlanDialog.plan}`}
                            </Alert>
                            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                                <Chip
                                    label={`${t('currentExpiry') || 'Hết hạn hiện tại'}: ${extendPlanDialog.planExpiresAt ? new Date(extendPlanDialog.planExpiresAt).toLocaleDateString(dateLocale) : (t('noExpiry') || 'Chưa có')}`}
                                    color={extendPlanDialog.planExpiresAt ? 'warning' : 'default'}
                                    variant="outlined"
                                />
                                {extendDays > 0 && (
                                    <Chip
                                        label={`${t('newExpiry') || 'Hết hạn mới'}: ${new Date(
                                            extendPlanDialog.planExpiresAt
                                                ? new Date(extendPlanDialog.planExpiresAt).getTime() + extendDays * 24 * 60 * 60 * 1000
                                                : Date.now() + extendDays * 24 * 60 * 60 * 1000
                                        ).toLocaleDateString(dateLocale)}`}
                                        color="success"
                                        variant="filled"
                                    />
                                )}
                            </Box>
                            <TextField
                                fullWidth
                                type="number"
                                label={t('extendDays') || 'Số ngày gia hạn'}
                                value={extendDays}
                                onChange={(e) => setExtendDays(parseInt(e.target.value) || 0)}
                                inputProps={{ min: 1 }}
                                helperText={t('extendDaysHelper') || 'Số ngày sẽ được cộng thêm vào thời hạn hiện tại'}
                                sx={textFieldStyles}
                            />
                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                {[7, 14, 30, 60, 90, 180, 365].map((days) => {
                                    let label = `${days} ${t('daysUnit') || 'ngày'}`;
                                    if (days === 30) label = `1 ${t('monthUnit') || 'tháng'}`;
                                    else if (days === 60) label = `2 ${t('monthUnit') || 'tháng'}`;
                                    else if (days === 90) label = `3 ${t('monthUnit') || 'tháng'}`;
                                    else if (days === 180) label = `6 ${t('monthUnit') || 'tháng'}`;
                                    else if (days === 365) label = `1 ${t('yearUnit') || 'năm'}`;
                                    return (
                                        <Chip
                                            key={days}
                                            label={label}
                                            onClick={() => setExtendDays(days)}
                                            color={extendDays === days ? 'primary' : 'default'}
                                            variant={extendDays === days ? 'filled' : 'outlined'}
                                            sx={{ cursor: 'pointer' }}
                                        />
                                    );
                                })}
                            </Box>
                            <TextField
                                fullWidth
                                label={t('extendReason') || 'Lý do gia hạn'}
                                value={extendReason}
                                onChange={(e) => setExtendReason(e.target.value)}
                                multiline
                                rows={2}
                                placeholder={t('extendReasonPlaceholder') || 'VD: Khuyến mãi, bù đắp sự cố...'}
                                sx={textFieldStyles}
                            />
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{
                    bgcolor: 'background.paper',
                    px: 3,
                    py: 2,
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    gap: 1
                }}>
                    <Button
                        onClick={() => {
                            setExtendPlanDialog(null);
                            setExtendDays(30);
                            setExtendReason('');
                        }}
                        sx={{ textTransform: 'none', borderRadius: 2 }}
                    >
                        {t('cancel')}
                    </Button>
                    <Button
                        variant="contained"
                        color="info"
                        onClick={handleExtendPlan}
                        disabled={saving || extendDays <= 0}
                        sx={{
                            textTransform: 'none',
                            borderRadius: 2,
                            px: 3,
                            minWidth: 120
                        }}
                    >
                        {saving ? <CircularProgress size={20} color="inherit" /> : (t('extendPlanConfirm') || 'Gia hạn')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Change Plan Dialog */}
            <Dialog
                open={!!changePlanDialog}
                onClose={() => {
                    setChangePlanDialog(null);
                    setNewPlan('');
                    setPlanDuration(30);
                    setChangePlanReason('');
                }}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: 'background.paper',
                        borderRadius: 3,
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
                    }
                }}
            >
                <DialogTitle sx={{
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    fontWeight: 600,
                    pb: 2,
                    borderBottom: '1px solid',
                    borderColor: 'divider'
                }}>
                    {t('changePlanTitle') || 'Cấp gói dịch vụ cho người dùng'}
                </DialogTitle>
                <DialogContent sx={{
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    pt: 3
                }}>
                    {changePlanDialog && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                            <Alert severity="info" sx={{ mb: 1 }}>
                                {t('changePlanInfo', { email: changePlanDialog.email }) ||
                                    `Thay đổi gói dịch vụ cho user ${changePlanDialog.email}`}
                            </Alert>
                            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                                <Chip
                                    label={`${t('currentPlanLabel') || 'Gói hiện tại'}: ${changePlanDialog.plan}`}
                                    color="default"
                                    variant="outlined"
                                />
                            </Box>
                            <FormControl fullWidth>
                                <InputLabel sx={{ color: 'text.secondary' }}>{t('newPlanLabel') || 'Gói mới'}</InputLabel>
                                <Select
                                    value={newPlan}
                                    label={t('newPlanLabel') || 'Gói mới'}
                                    onChange={(e) => setNewPlan(e.target.value)}
                                    sx={{
                                        bgcolor: 'background.paper',
                                        color: 'text.primary',
                                        '& .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'divider',
                                        },
                                        '&:hover .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'primary.main',
                                        },
                                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                            borderColor: 'primary.main',
                                        },
                                    }}
                                    MenuProps={{
                                        PaperProps: {
                                            sx: {
                                                bgcolor: 'background.paper',
                                                color: 'text.primary',
                                                '& .MuiMenuItem-root': {
                                                    color: 'text.primary',
                                                    '&:hover': {
                                                        bgcolor: 'action.hover',
                                                    },
                                                    '&.Mui-selected': {
                                                        bgcolor: 'primary.main',
                                                        color: 'primary.contrastText',
                                                        '&:hover': {
                                                            bgcolor: 'primary.dark',
                                                        },
                                                    },
                                                },
                                            },
                                        },
                                    }}
                                >
                                    {availablePlans.map((plan) => (
                                        <MenuItem key={plan.slug} value={plan.slug}>{plan.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <TextField
                                fullWidth
                                type="number"
                                label={t('planDuration') || 'Thời hạn (ngày)'}
                                value={planDuration}
                                onChange={(e) => setPlanDuration(parseInt(e.target.value) || 0)}
                                inputProps={{ min: 1 }}
                                helperText={t('planDurationHelper') || 'Số ngày sử dụng gói dịch vụ mới'}
                                sx={textFieldStyles}
                            />
                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                {[7, 14, 30, 60, 90, 180, 365].map((days) => {
                                    let label = `${days} ${t('daysUnit') || 'ngày'}`;
                                    if (days === 30) label = `1 ${t('monthUnit') || 'tháng'}`;
                                    else if (days === 60) label = `2 ${t('monthUnit') || 'tháng'}`;
                                    else if (days === 90) label = `3 ${t('monthUnit') || 'tháng'}`;
                                    else if (days === 180) label = `6 ${t('monthUnit') || 'tháng'}`;
                                    else if (days === 365) label = `1 ${t('yearUnit') || 'năm'}`;
                                    return (
                                        <Chip
                                            key={days}
                                            label={label}
                                            onClick={() => setPlanDuration(days)}
                                            color={planDuration === days ? 'primary' : 'default'}
                                            variant={planDuration === days ? 'filled' : 'outlined'}
                                            sx={{ cursor: 'pointer' }}
                                        />
                                    );
                                })}
                            </Box>
                            <TextField
                                fullWidth
                                label={t('changePlanReason') || 'Lý do thay đổi'}
                                value={changePlanReason}
                                onChange={(e) => setChangePlanReason(e.target.value)}
                                multiline
                                rows={2}
                                placeholder={t('changePlanReasonPlaceholder') || 'VD: Nâng cấp theo yêu cầu, khuyến mãi...'}
                                sx={textFieldStyles}
                            />
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{
                    bgcolor: 'background.paper',
                    px: 3,
                    py: 2,
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    gap: 1
                }}>
                    <Button
                        onClick={() => {
                            setChangePlanDialog(null);
                            setNewPlan('');
                            setPlanDuration(30);
                            setChangePlanReason('');
                        }}
                        sx={{ textTransform: 'none', borderRadius: 2 }}
                    >
                        {t('cancel')}
                    </Button>
                    <Button
                        variant="contained"
                        color="secondary"
                        onClick={handleChangePlan}
                        disabled={saving || !newPlan || planDuration <= 0}
                        sx={{
                            textTransform: 'none',
                            borderRadius: 2,
                            px: 3,
                            minWidth: 120
                        }}
                    >
                        {saving ? <CircularProgress size={20} color="inherit" /> : (t('changePlanConfirm') || 'Xác nhận')}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
