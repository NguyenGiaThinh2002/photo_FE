'use client';

import { useEffect, useState, memo, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Button,
    TextField,
    Switch,
    Alert,
    CircularProgress,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Paper,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    IconButton,
    Chip,
} from '@mui/material';
import {
    Save as SaveIcon,
    Public as GlobeIcon,
    Security as ShieldIcon,
    Key as KeyIcon,
    Warning as WarningIcon,
    Delete as DeleteIcon,
    Refresh as RefreshIcon,
    Add as AddIcon,
    ContactPhone as ContactIcon,
    Check as CheckIcon,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { adminService, SystemSettings, ContactLink } from '@/services/admin.service';
import Image from 'next/image';

// Logo images from public folder
const ICON_LOGOS: Record<string, string> = {
    facebook: '/icon/facebook.png',
    zalo: '/icon/zalo-icon.png',
    telegram: '/icon/mes.png',
    phone: '/icon/call.png',
    email: '/icon/email.png',
    website: '/icon/Blog.png',
    messenger: '/icon/mes.png',
    instagram: '/icon/Instagram.png',
    youtube: '/icon/Youtube.png',
    tiktok: '/icon/tiktok.png',
    twitter: '/icon/Twitter.png',
    linkedin: '/icon/Blog.png',
    discord: '/icon/Blog.png',
    whatsapp: '/icon/call.png',
};

const ICON_OPTIONS: { value: string; label?: string; labelKey?: string }[] = [
    { value: 'facebook', label: 'Facebook' },
    { value: 'zalo', label: 'Zalo' },
    { value: 'telegram', label: 'Telegram' },
    { value: 'phone', labelKey: 'iconPhone' },
    { value: 'email', label: 'Email' },
    { value: 'website', label: 'Website' },
    { value: 'messenger', label: 'Messenger' },
    { value: 'instagram', label: 'Instagram' },
    { value: 'youtube', label: 'YouTube' },
    { value: 'tiktok', label: 'TikTok' },
    { value: 'twitter', label: 'Twitter' },
    { value: 'linkedin', label: 'LinkedIn' },
    { value: 'discord', label: 'Discord' },
    { value: 'whatsapp', label: 'WhatsApp' },
];

// Memoized Contact Link Item to prevent unnecessary re-renders
interface ContactLinkItemProps {
    link: ContactLink;
    index: number;
    locale: string;
    onUpdate: (index: number, field: keyof ContactLink, value: any) => void;
    onRemove: (index: number) => void;
}

const ContactLinkItem = memo(function ContactLinkItem({ link, index, locale, onUpdate, onRemove }: ContactLinkItemProps) {
    const t = useTranslations('admin.settings');
    const [localUrl, setLocalUrl] = useState(link.url);
    const [isChanged, setIsChanged] = useState(false);

    // Sync local state when link.url changes from outside (e.g., initial load)
    useEffect(() => {
        setLocalUrl(link.url);
        setIsChanged(false);
    }, [link._id]); // Only sync on link change, not on every url change

    const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setLocalUrl(e.target.value);
        setIsChanged(e.target.value !== link.url);
    };

    const handleSaveUrl = () => {
        if (localUrl !== link.url) {
            onUpdate(index, 'url', localUrl);
            setIsChanged(false);
        }
    };

    const logoSrc = ICON_LOGOS[link.icon] || '/icon/Blog.png';

    return (
        <Paper sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: '#f9fafb', borderRadius: 2, border: '1px solid #e5e7eb' }}>
            <Box sx={{ display: 'flex', gap: { xs: 1.5, sm: 2 }, flexWrap: 'wrap', alignItems: 'center' }}>
                {/* Icon Preview */}
                <Box sx={{
                    width: { xs: 32, sm: 40 },
                    height: { xs: 32, sm: 40 },
                    borderRadius: 2,
                    bgcolor: '#f3f4f6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    overflow: 'hidden',
                    transition: 'transform 0.2s',
                    '&:hover': { transform: 'scale(1.1)' }
                }}>
                    <Image src={logoSrc} alt={link.icon} width={28} height={28} style={{ objectFit: 'contain' }} />
                </Box>
                <FormControl size="small" sx={{ minWidth: { xs: 120, sm: 150 }, flex: { xs: 1, sm: 'none' } }}>
                    <InputLabel sx={{ fontSize: { xs: '0.75rem', sm: '1rem' } }}>Icon</InputLabel>
                    <Select
                        value={link.icon}
                        label="Icon"
                        onChange={(e) => onUpdate(index, 'icon', e.target.value)}
                        sx={{ borderRadius: 2 }}
                        renderValue={(value) => {
                            const opt = ICON_OPTIONS.find(o => o.value === value);
                            if (!opt) return value;
                            return opt.labelKey ? t(opt.labelKey) : opt.label;
                        }}
                    >
                        {ICON_OPTIONS.map(opt => {
                            const optLogo = ICON_LOGOS[opt.value] || '/icon/Blog.png';
                            const optLabel = opt.labelKey ? t(opt.labelKey) : (opt.label || '');
                            return (
                                <MenuItem key={opt.value} value={opt.value}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                        <Box sx={{
                                            width: 24,
                                            height: 24,
                                            borderRadius: 1,
                                            bgcolor: '#f3f4f6',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            overflow: 'hidden'
                                        }}>
                                            <Image src={optLogo} alt={optLabel} width={18} height={18} style={{ objectFit: 'contain' }} />
                                        </Box>
                                        <span>{optLabel}</span>
                                    </Box>
                                </MenuItem>
                            );
                        })}
                    </Select>
                </FormControl>
                <TextField
                    size="small"
                    label="URL"
                    value={localUrl}
                    onChange={handleUrlChange}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveUrl();
                        }
                    }}
                    placeholder="https://..."
                    sx={{
                        flex: { xs: '1 1 100%', sm: '1 1 300px' },
                        order: { xs: 1, sm: 0 },
                        '& .MuiOutlinedInput-root': { borderRadius: 2 },
                        '& .MuiInputBase-input': { fontSize: { xs: '0.85rem', sm: '1rem' } }
                    }}
                />
                {isChanged && (
                    <IconButton
                        color="success"
                        size="small"
                        onClick={handleSaveUrl}
                        sx={{
                            bgcolor: '#dcfce7',
                            '&:hover': { bgcolor: '#bbf7d0' },
                            animation: 'pulse 1.5s infinite'
                        }}
                        title={t('saveUrl')}
                    >
                        <CheckIcon fontSize="small" />
                    </IconButton>
                )}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                        label={link.isActive ? t('active') : t('hidden')}
                        color={link.isActive ? 'success' : 'default'}
                        size="small"
                        onClick={() => onUpdate(index, 'isActive', !link.isActive)}
                        sx={{ cursor: 'pointer' }}
                    />
                    <IconButton
                        color="error"
                        size="small"
                        onClick={() => onRemove(index)}
                    >
                        <DeleteIcon fontSize="small" />
                    </IconButton>
                </Box>
            </Box>
        </Paper>
    );
});

// Memoized SiteNameField to prevent re-render
interface SiteNameFieldProps {
    value: string;
    locale: string;
    t: any;
    onChange: (value: string) => void;
}

const SiteNameField = memo(function SiteNameField({ value, locale, t, onChange }: SiteNameFieldProps) {
    const [localValue, setLocalValue] = useState(value);
    const [isChanged, setIsChanged] = useState(false);

    useEffect(() => {
        setLocalValue(value);
        setIsChanged(false);
    }, [value]);

    const handleSave = () => {
        if (localValue !== value) {
            onChange(localValue);
            setIsChanged(false);
        }
    };

    return (
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flex: 1 }}>
            <TextField
                fullWidth
                label={t('general.siteName')}
                value={localValue}
                onChange={(e) => {
                    setLocalValue(e.target.value);
                    setIsChanged(e.target.value !== value);
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSave();
                    }
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                helperText={t('displayNameHelper')}
            />
            {isChanged && (
                <IconButton
                    color="success"
                    size="small"
                    onClick={handleSave}
                    sx={{
                        mt: 1,
                        bgcolor: '#dcfce7',
                        '&:hover': { bgcolor: '#bbf7d0' },
                    }}
                    title={t('save')}
                >
                    <CheckIcon fontSize="small" />
                </IconButton>
            )}
        </Box>
    );
});

const SectionCard = memo(function SectionCard({ icon: Icon, iconColor, title, children }: { icon: any; iconColor: string; title: string; children: React.ReactNode }) {
    return (
        <Card sx={{ borderRadius: 3, border: '1px solid #e5e7eb', mb: 3 }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                    <Icon sx={{ color: iconColor, fontSize: { xs: 20, sm: 24 } }} />
                    <Typography variant="h6" fontWeight={600} sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>{title}</Typography>
                </Box>
                {children}
            </CardContent>
        </Card>
    );
});

const ToggleRow = memo(function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
    return (
        <Paper sx={{
            display: 'flex',
            alignItems: { xs: 'flex-start', sm: 'center' },
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            p: { xs: 2, sm: 2.5 },
            gap: { xs: 1.5, sm: 2 },
            bgcolor: '#f9fafb',
            borderRadius: 2,
            mb: 2
        }}>
            <Box sx={{ flex: 1 }}>
                <Typography fontWeight={500} sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>{label}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{description}</Typography>
            </Box>
            <Switch checked={checked} onChange={(e) => onChange(e.target.checked)} color="primary" sx={{ alignSelf: { xs: 'flex-end', sm: 'center' } }} />
        </Paper>
    );
});

export default function SettingsPage() {
    const t = useTranslations('admin.settings');
    const locale = useLocale();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [settings, setSettings] = useState<SystemSettings>({
        siteName: 'Appvip',
        siteDescription: 'Nền tảng AI đa năng',
        maintenanceMode: false,
        allowRegistration: true,
        emailVerificationRequired: false,
        defaultPlan: 'free',
        maxFreeImages: 50,
        maxFreeChats: 10000,
        supportEmail: 'support@appvip.vn',
        contactLinks: []
    });

    const [confirmDialog, setConfirmDialog] = useState<{
        open: boolean;
        title: string;
        message: string;
        action: () => void;
    }>({ open: false, title: '', message: '', action: () => { } });

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            setLoading(true);
            const data = await adminService.getSettings();
            setSettings(data);
        } catch (error: any) {
            console.error('Error loading settings:', error);
            toast.error(t('loadError') || 'Không thể tải cài đặt');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            // Clean up contact links before saving - remove temp _id and ensure name has value
            const cleanedSettings = {
                ...settings,
                contactLinks: settings.contactLinks?.map(link => {
                    const cleanLink: any = {
                        name: link.name || link.icon || 'link', // Ensure name has value
                        icon: link.icon,
                        url: link.url,
                        isActive: link.isActive
                    };
                    // Only include _id if it's a valid MongoDB ObjectId (24 hex chars)
                    if (link._id && /^[0-9a-fA-F]{24}$/.test(link._id)) {
                        cleanLink._id = link._id;
                    }
                    return cleanLink;
                }) || []
            };
            await adminService.updateSettings(cleanedSettings);
            toast.success(t('saved'));
            // Reload to get proper _ids from server
            loadSettings();
        } catch (error: any) {
            console.error('Error saving settings:', error);
            toast.error(t('saveError') || 'Không thể lưu cài đặt');
        } finally {
            setSaving(false);
        }
    };

    const handleClearCache = async () => {
        try {
            await adminService.clearCache();
            toast.success(t('cacheCleared') || 'Đã xóa cache thành công');
        } catch (error: any) {
            console.error('Error clearing cache:', error);
            toast.error(t('cacheClearError') || 'Không thể xóa cache');
        } finally {
            setConfirmDialog({ ...confirmDialog, open: false });
        }
    };

    const handleResetUsage = async () => {
        try {
            const result = await adminService.resetUsage();
            toast.success(result.message || t('usageReset') || 'Đã reset usage thành công');
        } catch (error: any) {
            console.error('Error resetting usage:', error);
            toast.error(t('usageResetError') || 'Không thể reset usage');
        } finally {
            setConfirmDialog({ ...confirmDialog, open: false });
        }
    };

    const openConfirmDialog = (title: string, message: string, action: () => void) => {
        setConfirmDialog({ open: true, title, message, action });
    };

    const handleChange = (field: string, value: any) => {
        setSettings(prev => ({ ...prev, [field]: value }));
    };

    // Contact Links handlers
    const addContactLink = () => {
        const newLink: ContactLink = {
            _id: `temp_${Date.now()}`, // Temporary ID for new links
            name: '',
            icon: 'website',
            url: '',
            isActive: true
        };
        setSettings(prev => ({
            ...prev,
            contactLinks: [...(prev.contactLinks || []), newLink]
        }));
    };

    const updateContactLink = useCallback((index: number, field: keyof ContactLink, value: any) => {
        setSettings(prev => ({
            ...prev,
            contactLinks: prev.contactLinks?.map((link, i) =>
                i === index ? { ...link, [field]: value } : link
            ) || []
        }));
    }, []);

    const removeContactLink = useCallback((index: number) => {
        setSettings(prev => ({
            ...prev,
            contactLinks: prev.contactLinks?.filter((_, i) => i !== index) || []
        }));
    }, []);

    const handleSiteNameChange = useCallback((value: string) => {
        setSettings(prev => ({ ...prev, siteName: value }));
    }, []);

    const handleToggleChange = useCallback((field: string, checked: boolean) => {
        setSettings(prev => ({ ...prev, [field]: checked }));
    }, []);

    // Pre-defined toggle handlers to avoid useCallback in JSX (React hooks rule)
    const handleMaintenanceModeToggle = useCallback((checked: boolean) => {
        handleToggleChange('maintenanceMode', checked);
    }, [handleToggleChange]);

    const handleAllowRegistrationToggle = useCallback((checked: boolean) => {
        handleToggleChange('allowRegistration', checked);
    }, [handleToggleChange]);

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>
            {/* Header */}
            <Box sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', sm: 'center' },
                mb: { xs: 3, sm: 4 },
                gap: 2
            }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.125rem' } }}>{t('title')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>{t('description')}</Typography>
                </Box>
                <Button
                    variant="contained"
                    onClick={handleSave}
                    disabled={saving}
                    startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                    sx={{ borderRadius: 2, textTransform: 'none', px: 3, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    {saving ? t('saving') : t('saveSettings')}
                </Button>
            </Box>

            {/* General Settings */}
            <SectionCard icon={GlobeIcon} iconColor="#3b82f6" title={t('general.title')}>
                <SiteNameField
                    value={settings.siteName}
                    locale={locale}
                    t={t}
                    onChange={handleSiteNameChange}
                />
            </SectionCard>

            {/* Security Settings - Note: These are for future use */}
            <SectionCard icon={ShieldIcon} iconColor="#22c55e" title={t('security.title')}>
                <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
                    {t('securityNote')}
                </Alert>
                <ToggleRow
                    label={t('security.maintenanceMode')}
                    description={t('security.maintenanceModeDesc')}
                    checked={settings.maintenanceMode}
                    onChange={handleMaintenanceModeToggle}
                />
                <ToggleRow
                    label={t('security.allowRegistration')}
                    description={t('security.allowRegistrationDesc')}
                    checked={settings.allowRegistration}
                    onChange={handleAllowRegistrationToggle}
                />
            </SectionCard>

            {/* Contact Links */}
            <SectionCard icon={ContactIcon} iconColor="#ec4899" title={t('contactLinksSidebar')}>
                <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
                    {t('contactLinksInfo')}
                </Alert>

                {/* Contact Links List */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 2 }}>
                    {settings.contactLinks?.map((link, index) => (
                        <ContactLinkItem
                            key={link._id || `link_${index}`}
                            link={link}
                            index={index}
                            locale={locale}
                            onUpdate={updateContactLink}
                            onRemove={removeContactLink}
                        />
                    ))}
                </Box>

                <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={addContactLink}
                    sx={{ borderRadius: 2, textTransform: 'none' }}
                >
                    {t('addLink')}
                </Button>
            </SectionCard>

            {/* API Keys Section */}
            <SectionCard icon={KeyIcon} iconColor="#f59e0b" title={t('apiKeys.title')}>
                <Alert severity="warning" sx={{ mb: 3, borderRadius: 2, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    <strong>{t('apiKeysNote')}</strong> {t('apiKeysConfigNote')} <code style={{ background: '#fef3c7', padding: '2px 6px', borderRadius: 4, fontSize: '0.75rem' }}>.env</code> {t('backend')}.
                    {t('apiKeysChangeNote')}
                </Alert>
                <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                    gap: 2
                }}>
                    {['GOOGLE_API_KEY', 'STRIPE_SECRET_KEY', 'MONGODB_URI', 'JWT_SECRET'].map((keyName) => (
                        <Paper key={keyName} sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: '#f9fafb', borderRadius: 2 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' } }}>{keyName}</Typography>
                            <Typography fontFamily="monospace" sx={{ fontSize: { xs: 12, sm: 14 } }}>••••••••••••••••</Typography>
                        </Paper>
                    ))}
                </Box>
            </SectionCard>

            {/* Danger Zone */}
            < Card sx={{ borderRadius: 3, border: '1px solid #fecaca' }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                        <WarningIcon sx={{ color: '#dc2626', fontSize: { xs: 20, sm: 24 } }} />
                        <Typography variant="h6" fontWeight={600} color="error.main" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>{t('dangerZone')}</Typography>
                    </Box>

                    <Paper sx={{
                        display: 'flex',
                        alignItems: { xs: 'stretch', sm: 'center' },
                        flexDirection: { xs: 'column', sm: 'row' },
                        justifyContent: 'space-between',
                        p: { xs: 2, sm: 2.5 },
                        bgcolor: '#fef2f2',
                        borderRadius: 2,
                        mb: 2,
                        gap: 2
                    }}>
                        <Box>
                            <Typography fontWeight={500} color="error.dark" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>{t('clearCacheTitle')}</Typography>
                            <Typography variant="body2" color="error.main" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('clearCacheDesc')}</Typography>
                        </Box>
                        <Button
                            variant="contained"
                            color="error"
                            startIcon={<DeleteIcon />}
                            onClick={() => openConfirmDialog(
                                t('clearCacheConfirmTitle') || 'Xác nhận xóa cache',
                                t('clearCacheConfirmDesc') || 'Bạn có chắc chắn muốn xóa tất cả cache? Hành động này không thể hoàn tác.',
                                handleClearCache
                            )}
                            sx={{ borderRadius: 2, textTransform: 'none', flexShrink: 0 }}
                        >
                            {t('clearCacheButton')}
                        </Button>
                    </Paper>

                    <Paper sx={{
                        display: 'flex',
                        alignItems: { xs: 'stretch', sm: 'center' },
                        flexDirection: { xs: 'column', sm: 'row' },
                        justifyContent: 'space-between',
                        p: { xs: 2, sm: 2.5 },
                        bgcolor: '#fef2f2',
                        borderRadius: 2,
                        gap: 2
                    }}>
                        <Box>
                            <Typography fontWeight={500} color="error.dark" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>{t('resetUsageThisMonth')}</Typography>
                            <Typography variant="body2" color="error.main" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('resetUsageDesc')}</Typography>
                        </Box>
                        <Button
                            variant="contained"
                            color="error"
                            startIcon={<RefreshIcon />}
                            onClick={() => openConfirmDialog(
                                t('resetUsageConfirmTitle') || 'Xác nhận reset usage',
                                t('resetUsageConfirmDesc') || 'Bạn có chắc chắn muốn reset tất cả usage về 0? Hành động này sẽ ảnh hưởng đến tất cả người dùng.',
                                handleResetUsage
                            )}
                            sx={{ borderRadius: 2, textTransform: 'none', flexShrink: 0 }}
                        >
                            {t('resetUsageButtonShort')}
                        </Button>
                    </Paper>
                </CardContent>
            </Card >

            {/* Confirm Dialog */}
            < Dialog
                open={confirmDialog.open}
                onClose={() => setConfirmDialog({ ...confirmDialog, open: false })}
                fullWidth
                maxWidth="sm"
                PaperProps={{ sx: { borderRadius: 3, m: { xs: 2, sm: 3 } } }}
            >
                <DialogTitle sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>{confirmDialog.title}</DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ fontSize: { xs: '0.85rem', sm: '1rem' } }}>{confirmDialog.message}</DialogContentText>
                </DialogContent>
                <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, gap: 1 }}>
                    <Button onClick={() => setConfirmDialog({ ...confirmDialog, open: false })} color="inherit" sx={{ borderRadius: 2 }}>
                        {t('cancel') || 'Hủy'}
                    </Button>
                    <Button onClick={confirmDialog.action} color="error" variant="contained" sx={{ borderRadius: 2 }}>
                        {t('confirm') || 'Xác nhận'}
                    </Button>
                </DialogActions>
            </Dialog >
        </Box >
    );
}
