'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { useTranslations, useLocale } from 'next-intl';
import {
    Box,
    Drawer,
    AppBar,
    Toolbar,
    List,
    Typography,
    Divider,
    IconButton,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Avatar,
    Chip,
    useTheme,
    useMediaQuery,
    Tooltip,
    Menu,
    MenuItem,
    alpha,
    Button,
} from '@mui/material';
import {
    Menu as MenuIcon,
    ChevronLeft as ChevronLeftIcon,
    Dashboard as DashboardIcon,
    People as PeopleIcon,
    VpnKey as VpnKeyIcon,
    CreditCard as CreditCardIcon,
    BarChart as BarChartIcon,
    Settings as SettingsIcon,
    Logout as LogoutIcon,
    Shield as ShieldIcon,
    Inventory as InventoryIcon,
    ArrowBack as ArrowBackIcon,
    Language as LanguageIcon,
    Check as CheckIcon,
    Image as ImageIcon,
} from '@mui/icons-material';
import { useAuth } from '@/hooks/useAuth';
import { ProtectedRoute, Loading } from '@/components';

const drawerWidth = 260;
const collapsedDrawerWidth = 68;

interface AdminLayoutProps {
    children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
    const { user, isLoading } = useAuth({ required: true });
    const [open, setOpen] = useState(true);
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [langAnchorEl, setLangAnchorEl] = useState<null | HTMLElement>(null);
    const pathname = usePathname();
    const localeFromHook = useLocale();
    // Also read locale directly from pathname as fallback
    const pathnameLocale = pathname.split('/')[1];
    const locale = (pathnameLocale === 'vi' || pathnameLocale === 'en') ? pathnameLocale : localeFromHook;
    const t = useTranslations('admin.layout');

    // Debug logging
    useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('[AdminLayout] Locale from hook:', localeFromHook, 'Locale from pathname:', pathnameLocale, 'Using:', locale);
        }
    }, [localeFromHook, pathnameLocale, locale]);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const isTablet = useMediaQuery(theme.breakpoints.down('lg'));

    // Auto-collapse sidebar on tablet/mobile
    useEffect(() => {
        if (isTablet && open) {
            setOpen(false);
        }
    }, [isTablet]);

    const locales = [
        { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
        { code: 'en', name: 'English', flag: '🇺🇸' },
    ];

    const menuItems = [
        { href: `/${locale}/admin`, icon: <DashboardIcon />, label: t('dashboard') },
        { href: `/${locale}/admin/users`, icon: <PeopleIcon />, label: t('userManagement') },
        { href: `/${locale}/admin/api-keys`, icon: <VpnKeyIcon />, label: t('apiKeyManagement') },
        { href: `/${locale}/admin/plans`, icon: <InventoryIcon />, label: t('planManagement') },
        { href: `/${locale}/admin/quick-actions`, icon: <ShieldIcon />, label: t('quickActions') },
        { href: `/${locale}/admin/ai-features`, icon: <ImageIcon />, label: locale === 'vi' ? 'Chỉnh sửa hình ảnh AI' : 'AI Image Editing' },
        { href: `/${locale}/admin/subscriptions`, icon: <CreditCardIcon />, label: t('payments') },
        { href: `/${locale}/admin/analytics`, icon: <BarChartIcon />, label: t('analytics') },
        { href: `/${locale}/admin/settings`, icon: <SettingsIcon />, label: t('settings') },
    ];

    const handleDrawerToggle = () => {
        setOpen(!open);
    };

    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleLangMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setLangAnchorEl(event.currentTarget);
    };

    const handleLangMenuClose = () => {
        setLangAnchorEl(null);
    };

    // Get path without locale
    const getPathWithoutLocale = () => {
        const segments = pathname.split('/').filter(Boolean);
        if (segments.length > 0 && locales.some(l => l.code === segments[0])) {
            segments.shift();
        }
        return segments.length > 0 ? '/' + segments.join('/') : '/';
    };

    const pathWithoutLocale = getPathWithoutLocale();
    const currentSearch = typeof window !== 'undefined' ? window.location.search : '';

    const handleLogout = async () => {
        handleMenuClose();
        await signOut({ callbackUrl: '/login' });
    };

    if (isLoading) {
        return <Loading fullScreen text={t('loading')} />;
    }

    const drawer = (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Logo */}
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: open ? 'space-between' : 'center',
                    px: 2,
                    py: 2,
                    minHeight: 64,
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Image
                        src="/icon/Logo Appvip/ivacon.1.png"
                        alt="Appvip Logo"
                        width={40}
                        height={40}
                        style={{ borderRadius: 8 }}
                    />
                    {open && (
                        <Typography variant="h6" fontWeight={700} color="white">
                            {t('adminPanel')}
                        </Typography>
                    )}
                </Box>
                {open && !isMobile && (
                    <IconButton onClick={handleDrawerToggle} sx={{ color: 'grey.400' }}>
                        <ChevronLeftIcon />
                    </IconButton>
                )}
            </Box>

            <Divider sx={{ borderColor: 'grey.800' }} />

            {/* Menu Items */}
            <List sx={{ flex: 1, px: 1.5, py: 2 }}>
                {menuItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <ListItem key={item.href} disablePadding sx={{ mb: 0.5 }}>
                            <Tooltip title={!open ? item.label : ''} placement="right">
                                <ListItemButton
                                    component={Link}
                                    href={item.href}
                                    sx={{
                                        borderRadius: 2,
                                        minHeight: 48,
                                        justifyContent: open ? 'initial' : 'center',
                                        px: 2.5,
                                        bgcolor: isActive ? alpha('#6366f1', 0.2) : 'transparent',
                                        '&:hover': {
                                            bgcolor: isActive ? alpha('#6366f1', 0.3) : 'grey.800',
                                        },
                                    }}
                                >
                                    <ListItemIcon
                                        sx={{
                                            minWidth: 0,
                                            mr: open ? 2 : 'auto',
                                            justifyContent: 'center',
                                            color: isActive ? '#818cf8' : 'grey.400',
                                        }}
                                    >
                                        {item.icon}
                                    </ListItemIcon>
                                    {open && (
                                        <ListItemText
                                            primary={item.label}
                                            primaryTypographyProps={{
                                                fontWeight: isActive ? 600 : 400,
                                                color: isActive ? 'white' : 'grey.300',
                                            }}
                                        />
                                    )}
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    );
                })}
            </List>

            {/* Bottom Actions */}
            <Box sx={{ p: 1.5 }}>
                <Divider sx={{ borderColor: 'grey.800', mb: 1.5 }} />

                <Tooltip title={!open ? t('backToDashboard') : ''} placement="right">
                    <ListItemButton
                        component={Link}
                        href={`/${locale}/dashboard`}
                        sx={{
                            borderRadius: 2,
                            minHeight: 48,
                            justifyContent: open ? 'initial' : 'center',
                            px: 2.5,
                            mb: 0.5,
                            '&:hover': { bgcolor: 'grey.800' },
                        }}
                    >
                        <ListItemIcon
                            sx={{
                                minWidth: 0,
                                mr: open ? 2 : 'auto',
                                justifyContent: 'center',
                                color: 'grey.400',
                            }}
                        >
                            <ArrowBackIcon />
                        </ListItemIcon>
                        {open && (
                            <ListItemText
                                primary={t('backToDashboard')}
                                primaryTypographyProps={{ color: 'grey.400' }}
                            />
                        )}
                    </ListItemButton>
                </Tooltip>

                <Tooltip title={!open ? t('logout') : ''} placement="right">
                    <ListItemButton
                        onClick={handleLogout}
                        sx={{
                            borderRadius: 2,
                            minHeight: 48,
                            justifyContent: open ? 'initial' : 'center',
                            px: 2.5,
                            '&:hover': { bgcolor: alpha('#ef4444', 0.1) },
                        }}
                    >
                        <ListItemIcon
                            sx={{
                                minWidth: 0,
                                mr: open ? 2 : 'auto',
                                justifyContent: 'center',
                                color: '#f87171',
                            }}
                        >
                            <LogoutIcon />
                        </ListItemIcon>
                        {open && (
                            <ListItemText
                                primary={t('logout')}
                                primaryTypographyProps={{ color: '#f87171' }}
                            />
                        )}
                    </ListItemButton>
                </Tooltip>
            </Box>
        </Box>
    );

    return (
        <ProtectedRoute requiredRole="admin">
            <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'grey.100' }}>
                {/* Sidebar */}
                <Drawer
                    variant={isMobile ? 'temporary' : 'permanent'}
                    open={isMobile ? open : true}
                    onClose={isMobile ? handleDrawerToggle : undefined}
                    sx={{
                        width: open ? drawerWidth : collapsedDrawerWidth,
                        flexShrink: 0,
                        '& .MuiDrawer-paper': {
                            width: open ? drawerWidth : collapsedDrawerWidth,
                            boxSizing: 'border-box',
                            bgcolor: '#111827',
                            borderRight: 'none',
                            transition: theme.transitions.create('width', {
                                easing: theme.transitions.easing.sharp,
                                duration: theme.transitions.duration.enteringScreen,
                            }),
                        },
                    }}
                >
                    {drawer}
                </Drawer>

                {/* Main Content */}
                <Box
                    component="main"
                    sx={{
                        flexGrow: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        minHeight: '100vh',
                        width: { md: `calc(100% - ${open ? drawerWidth : collapsedDrawerWidth}px)` },
                    }}
                >
                    {/* Top AppBar */}
                    <AppBar
                        position="sticky"
                        elevation={0}
                        sx={{
                            bgcolor: 'white',
                            borderBottom: '1px solid',
                            borderColor: 'grey.200',
                        }}
                    >
                        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 }, px: { xs: 1, sm: 2 } }}>
                            <IconButton
                                color="inherit"
                                edge="start"
                                onClick={handleDrawerToggle}
                                sx={{ mr: 2, color: 'grey.700', display: { md: 'none' } }}
                            >
                                <MenuIcon />
                            </IconButton>

                            {!isMobile && !open && (
                                <IconButton
                                    onClick={handleDrawerToggle}
                                    sx={{ mr: 2, color: 'grey.700' }}
                                >
                                    <MenuIcon />
                                </IconButton>
                            )}

                            <Box sx={{ flexGrow: 1 }} />

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1, md: 2 } }}>
                                {/* Language Switcher */}
                                <Button
                                    onClick={handleLangMenuOpen}
                                    startIcon={!isMobile ? <LanguageIcon /> : undefined}
                                    sx={{
                                        color: 'grey.700',
                                        textTransform: 'none',
                                        fontWeight: 500,
                                        minWidth: { xs: 'auto', sm: 'auto' },
                                        px: { xs: 1, sm: 2 },
                                        '&:hover': { bgcolor: 'grey.100' },
                                    }}
                                >
                                    {locales.find(l => l.code === locale)?.flag}
                                    <Box component="span" sx={{ display: { xs: 'none', md: 'inline' }, ml: 0.5 }}>
                                        {locales.find(l => l.code === locale)?.name}
                                    </Box>
                                </Button>

                                <Menu
                                    anchorEl={langAnchorEl}
                                    open={Boolean(langAnchorEl)}
                                    onClose={handleLangMenuClose}
                                    transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                                    anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                                    PaperProps={{
                                        elevation: 3,
                                        sx: { mt: 1, minWidth: 180 },
                                    }}
                                >
                                    {locales.map((localeItem) => {
                                        const isActive = locale === localeItem.code;
                                        const href = `/${localeItem.code}${pathWithoutLocale}${currentSearch}`;

                                        return (
                                            <MenuItem
                                                key={localeItem.code}
                                                component="a"
                                                href={href}
                                                onClick={(e) => {
                                                    // Set cookie before navigation
                                                    if (typeof document !== 'undefined') {
                                                        document.cookie = `locale=${localeItem.code}; path=/; max-age=31536000; SameSite=Lax`;
                                                    }
                                                    handleLangMenuClose();
                                                    // Let browser handle navigation naturally
                                                }}
                                                selected={isActive}
                                            >
                                                <ListItemIcon sx={{ minWidth: 36 }}>
                                                    <span style={{ fontSize: '1.25rem' }}>{localeItem.flag}</span>
                                                </ListItemIcon>
                                                <ListItemText primary={localeItem.name} />
                                                {isActive && (
                                                    <CheckIcon sx={{ ml: 2, fontSize: 18, color: 'primary.main' }} />
                                                )}
                                            </MenuItem>
                                        );
                                    })}
                                </Menu>

                                <Chip
                                    label={t('adminLabel')}
                                    size="small"
                                    sx={{
                                        bgcolor: '#fee2e2',
                                        color: '#dc2626',
                                        fontWeight: 600,
                                        fontSize: { xs: '0.65rem', sm: '0.75rem' },
                                        height: { xs: 22, sm: 24 },
                                        display: { xs: 'none', sm: 'flex' },
                                    }}
                                />

                                <Tooltip title={user?.email || ''}>
                                    <IconButton onClick={handleMenuOpen} sx={{ p: 0 }}>
                                        <Avatar
                                            sx={{
                                                width: 36,
                                                height: 36,
                                                bgcolor: '#6366f1',
                                                fontSize: '0.875rem',
                                            }}
                                        >
                                            {user?.email?.charAt(0).toUpperCase()}
                                        </Avatar>
                                    </IconButton>
                                </Tooltip>
                            </Box>

                            <Menu
                                anchorEl={anchorEl}
                                open={Boolean(anchorEl)}
                                onClose={handleMenuClose}
                                onClick={handleMenuClose}
                                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                                PaperProps={{
                                    elevation: 3,
                                    sx: { mt: 1, minWidth: 200 },
                                }}
                            >
                                <Box sx={{ px: 2, py: 1.5 }}>
                                    <Typography variant="subtitle2" fontWeight={600}>
                                        {user?.email}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {t('administrator')}
                                    </Typography>
                                </Box>
                                <Divider />
                                <MenuItem component={Link} href={`/${locale}/dashboard`}>
                                    <ListItemIcon>
                                        <DashboardIcon fontSize="small" />
                                    </ListItemIcon>
                                    {t('backToDashboard')}
                                </MenuItem>
                                <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
                                    <ListItemIcon>
                                        <LogoutIcon fontSize="small" sx={{ color: 'error.main' }} />
                                    </ListItemIcon>
                                    {t('logout')}
                                </MenuItem>
                            </Menu>
                        </Toolbar>
                    </AppBar>

                    {/* Page Content */}
                    <Box sx={{ p: { xs: 1.5, sm: 2, md: 3, lg: 4 }, flexGrow: 1, overflowY: 'auto' }}>
                        <Box sx={{ maxWidth: 1600, mx: 'auto', width: '100%' }}>
                            {children}
                        </Box>
                    </Box>
                </Box>
            </Box>
        </ProtectedRoute>
    );
}
