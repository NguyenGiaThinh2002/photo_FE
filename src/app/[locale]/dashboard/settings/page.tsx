'use client';

import { useEffect, useState, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import {
    Settings,
    Key,
    Shield,
    Server,
    User,
    Bell,
    Palette,
    Globe,
    Eye,
    EyeOff,
    CheckCircle,
    XCircle,
    AlertTriangle,
    RefreshCw,
    Trash2,
    Info,
    Zap,
    Check,
    Sun,
    Moon,
    Monitor
} from 'lucide-react';
import { settingsService, UserSettings, ValidateKeyResult } from '@/services/settings.service';
import { useTheme } from '@/contexts/ThemeContext';
import { useUsage } from '@/contexts';

// Tab type
type TabType = 'api-key' | 'ui' | 'notifications' | 'security';

// Alert Dialog Component
const AlertDialog = ({
    isOpen,
    onClose,
    title,
    message,
    type = 'info',
    closeText = 'Đóng'
}: {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    message: string;
    type?: 'success' | 'error' | 'info' | 'warning';
    closeText?: string;
}) => {
    if (!isOpen) return null;

    const typeConfig = {
        success: { bg: 'bg-emerald-50', icon: CheckCircle, iconColor: 'text-emerald-600', borderColor: 'border-emerald-200' },
        error: { bg: 'bg-red-50', icon: XCircle, iconColor: 'text-red-600', borderColor: 'border-red-200' },
        warning: { bg: 'bg-amber-50', icon: AlertTriangle, iconColor: 'text-amber-600', borderColor: 'border-amber-200' },
        info: { bg: 'bg-blue-50', icon: Info, iconColor: 'text-blue-600', borderColor: 'border-blue-200' }
    };

    const config = typeConfig[type];
    const IconComponent = config.icon;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={onClose} />
                <div className="relative inline-block w-full max-w-md bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8">
                    <div className={`px-6 pt-6 pb-4 ${config.bg} border-b ${config.borderColor}`}>
                        <div className="flex items-center gap-3">
                            <div className={`h-10 w-10 rounded-full ${config.bg} border ${config.borderColor} flex items-center justify-center`}>
                                <IconComponent className={`h-5 w-5 ${config.iconColor}`} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
                        </div>
                    </div>
                    <div className="px-6 py-4">
                        <p className="text-gray-700 whitespace-pre-line">{message}</p>
                    </div>
                    <div className="px-6 py-4 bg-gray-50 flex justify-end">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 transition-colors font-medium"
                        >
                            {closeText}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Confirm Dialog Component
const ConfirmDialog = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = 'Xác nhận',
    cancelText = 'Hủy',
    type = 'warning'
}: {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
}) => {
    if (!isOpen) return null;

    const typeConfig = {
        danger: { bg: 'bg-red-50', icon: XCircle, iconColor: 'text-red-600', borderColor: 'border-red-200', btnColor: 'bg-red-600 hover:bg-red-700' },
        warning: { bg: 'bg-amber-50', icon: AlertTriangle, iconColor: 'text-amber-600', borderColor: 'border-amber-200', btnColor: 'bg-amber-600 hover:bg-amber-700' },
        info: { bg: 'bg-blue-50', icon: Info, iconColor: 'text-blue-600', borderColor: 'border-blue-200', btnColor: 'bg-blue-600 hover:bg-blue-700' }
    };

    const config = typeConfig[type];
    const IconComponent = config.icon;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={onClose} />
                <div className="relative inline-block w-full max-w-md bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8">
                    <div className={`px-6 pt-6 pb-4 ${config.bg} border-b ${config.borderColor}`}>
                        <div className="flex items-center gap-3">
                            <div className={`h-10 w-10 rounded-full ${config.bg} border ${config.borderColor} flex items-center justify-center`}>
                                <IconComponent className={`h-5 w-5 ${config.iconColor}`} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
                        </div>
                    </div>
                    <div className="px-6 py-4">
                        <p className="text-gray-700 whitespace-pre-line">{message}</p>
                    </div>
                    <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                        >
                            {cancelText}
                        </button>
                        <button
                            onClick={() => {
                                onConfirm();
                                onClose();
                            }}
                            className={`px-4 py-2 text-white rounded-lg transition-colors font-medium ${config.btnColor}`}
                        >
                            {confirmText}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// UI Settings Panel Component
const UISettingsPanel = ({
    settings,
    loadSettings,
    showAlert,
    t
}: {
    settings: UserSettings | null;
    loadSettings: () => void;
    showAlert: (title: string, message: string, type: 'success' | 'error' | 'info' | 'warning') => void;
    t: (key: string) => string;
}) => {
    const { theme, setTheme, resolvedTheme } = useTheme();

    const themeOptions = [
        {
            value: 'light' as const,
            label: t('settings.ui.themes.light'),
            icon: Sun,
            description: t('settings.ui.themeDescriptions.light'),
            preview: 'bg-white border-gray-200'
        },
        {
            value: 'dark' as const,
            label: t('settings.ui.themes.dark'),
            icon: Moon,
            description: t('settings.ui.themeDescriptions.dark'),
            preview: 'bg-gray-800 border-gray-600'
        },
        {
            value: 'system' as const,
            label: t('settings.ui.themes.system'),
            icon: Monitor,
            description: t('settings.ui.themeDescriptions.system'),
            preview: 'bg-gradient-to-r from-white to-gray-800 border-gray-400'
        }
    ];

    const handleThemeChange = async (newTheme: 'light' | 'dark' | 'system') => {
        try {
            await setTheme(newTheme);
            showAlert(t('common.success'), t('settings.ui.updateSuccess'), 'success');
        } catch (error: any) {
            showAlert(t('common.error'), error.message || t('errors.unknown'), 'error');
        }
    };

    return (
        <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-6">
            <div>
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Palette className="h-5 w-5 text-brand-500" />
                    {t('settings.ui.title')}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                    {t('settings.ui.description')}
                </p>
            </div>

            {/* Theme Selection */}
            <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">{t('settings.ui.theme')}</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {themeOptions.map((option) => {
                        const IconComponent = option.icon;
                        const isSelected = theme === option.value;

                        return (
                            <button
                                key={option.value}
                                onClick={() => handleThemeChange(option.value)}
                                className={`relative p-4 rounded-xl border-2 transition-all text-left ${isSelected
                                    ? 'border-brand-500 bg-brand-50'
                                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                    }`}
                            >
                                <div className="flex items-center gap-3 mb-2">
                                    <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${isSelected ? 'bg-brand-100' : 'bg-gray-100'
                                        }`}>
                                        <IconComponent className={`h-5 w-5 ${isSelected ? 'text-brand-500' : 'text-gray-500'
                                            }`} />
                                    </div>
                                    <div>
                                        <span className={`font-medium ${isSelected ? 'text-brand-600' : 'text-gray-900'
                                            }`}>
                                            {option.label}
                                        </span>
                                        {isSelected && (
                                            <span className="ml-2 px-1.5 py-0.5 text-xs bg-brand-100 text-brand-600 rounded">
                                                {t('settings.ui.using')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500">{option.description}</p>

                                {/* Theme Preview */}
                                <div className={`mt-3 h-8 rounded-lg border ${option.preview}`}>
                                    <div className="flex items-center gap-1 p-1.5">
                                        <div className={`w-2 h-2 rounded-full ${option.value === 'dark' ? 'bg-gray-600' : 'bg-gray-300'
                                            }`}></div>
                                        <div className={`flex-1 h-1.5 rounded ${option.value === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                                            }`}></div>
                                    </div>
                                </div>

                                {/* Selection indicator */}
                                {isSelected && (
                                    <div className="absolute top-2 right-2">
                                        <Check className="h-5 w-5 text-brand-500" />
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Current Theme Status */}
            <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                    {resolvedTheme === 'dark' ? (
                        <Moon className="h-5 w-5 text-indigo-500" />
                    ) : (
                        <Sun className="h-5 w-5 text-amber-500" />
                    )}
                    <div>
                        <p className="text-sm font-medium text-gray-900">
                            {t('settings.ui.currentTheme')}: {resolvedTheme === 'dark' ? t('settings.ui.themes.dark') : t('settings.ui.themes.light')}
                        </p>
                        {theme === 'system' && (
                            <p className="text-xs text-gray-500">
                                {t('settings.ui.followingSystem')}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Additional UI Settings */}
            <div className="space-y-3 pt-4 border-t border-gray-100">
                <label className="block text-sm font-medium text-gray-700">{t('settings.ui.otherOptions')}</label>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                        <p className="font-medium text-gray-900">{t('settings.ui.collapseSidebar')}</p>
                        <p className="text-sm text-gray-500">{t('settings.ui.collapseSidebarDesc')}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={settings?.uiSettings.sidebarCollapsed ?? false}
                            onChange={async (e) => {
                                try {
                                    await settingsService.updateUiSettings({ sidebarCollapsed: e.target.checked });
                                    loadSettings();
                                } catch (error: any) {
                                    showAlert(t('common.error'), error.message, 'error');
                                }
                            }}
                            className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                    </label>
                </div>
            </div>
        </div>
    );
};

export default function SettingsPage() {
    const t = useTranslations();
    const { refreshUsage } = useUsage();
    const [settings, setSettings] = useState<UserSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState<TabType>('api-key');

    // API Key form states
    const [apiKeySource, setApiKeySource] = useState<'system' | 'personal'>('system');
    const [personalApiKey, setPersonalApiKey] = useState('');
    const [personalProvider, setPersonalProvider] = useState<'gemini' | 'openai' | 'anthropic' | 'other'>('gemini');
    const [showKey, setShowKey] = useState(false);
    const [validating, setValidating] = useState(false);
    const [validationResult, setValidationResult] = useState<ValidateKeyResult | null>(null);

    // Alert Dialog
    const [alertDialog, setAlertDialog] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        type: 'success' | 'error' | 'info' | 'warning';
    }>({ isOpen: false, title: '', message: '', type: 'info' });

    // Confirm Dialog
    const [confirmDialog, setConfirmDialog] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm: () => void;
        type: 'danger' | 'warning' | 'info';
    }>({ isOpen: false, title: '', message: '', onConfirm: () => { }, type: 'warning' });

    const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
        setAlertDialog({ isOpen: true, title, message, type });
    };

    const showConfirm = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'warning' | 'info' = 'warning') => {
        setConfirmDialog({ isOpen: true, title, message, onConfirm, type });
    };

    const loadSettings = useCallback(async () => {
        try {
            setLoading(true);
            const data = await settingsService.getSettings();
            setSettings(data);
            setApiKeySource(data.apiKeySettings.source);
            setPersonalProvider(data.apiKeySettings.personalProvider);
        } catch (error: any) {
            showAlert(t('common.error'), error.message || t('errors.unknown'), 'error');
        } finally {
            setLoading(false);
        }
    }, [t]);

    useEffect(() => {
        loadSettings();
    }, [loadSettings]);

    const handleValidateKey = async () => {
        if (!personalApiKey) return;

        setValidating(true);
        setValidationResult(null);

        try {
            const result = await settingsService.validatePersonalApiKey(personalApiKey, personalProvider);
            setValidationResult(result);
        } catch (error: any) {
            setValidationResult({ isValid: false, error: error.message });
        } finally {
            setValidating(false);
        }
    };

    const handleSaveApiKeySettings = async () => {
        setSaving(true);

        try {
            if (apiKeySource === 'personal') {
                // Nếu có key mới, validate trước
                if (personalApiKey) {
                    const validation = await settingsService.validatePersonalApiKey(personalApiKey, personalProvider);
                    if (!validation.isValid) {
                        showAlert(t('settings.apiKey.keyInvalid'), validation.error || t('errors.unknown'), 'error');
                        setSaving(false);
                        return;
                    }
                }
            }

            const data: any = { source: apiKeySource };
            if (personalApiKey) {
                data.personalApiKey = personalApiKey;
                data.personalProvider = personalProvider;
                data.provider = personalProvider; // Specify which provider to update
            }

            await settingsService.updateApiKeySettings(data);
            showAlert(t('common.success'), t('settings.apiKey.saveSuccess'), 'success');
            setPersonalApiKey('');
            setValidationResult(null);

            // Reload settings và refresh usage context để cập nhật header ngay lập tức
            await loadSettings();
            await refreshUsage();
        } catch (error: any) {
            showAlert(t('common.error'), error.message || t('errors.unknown'), 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDeletePersonalKey = (provider?: string) => {
        const providerName = provider === 'gemini' ? 'Google Gemini' : provider === 'openai' ? 'OpenAI' : '';
        showConfirm(
            t('common.confirmDelete'),
            provider ? `${t('settings.apiKey.deleteConfirm')} (${providerName})` : t('settings.apiKey.deleteConfirm'),
            async () => {
                try {
                    await settingsService.deletePersonalApiKey(provider);
                    showAlert(t('common.success'), t('settings.apiKey.deleteSuccess'), 'success');

                    // Reload settings và refresh usage context để cập nhật header ngay lập tức
                    await loadSettings();
                    await refreshUsage();
                } catch (error: any) {
                    showAlert(t('common.error'), error.message || t('errors.unknown'), 'error');
                }
            },
            'danger'
        );
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500"></div>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 lg:p-8 space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                    <Settings className="h-7 w-7 text-brand-500" />
                    {t('settings.title')}
                </h1>
                <p className="text-gray-500 mt-1">{t('settings.description')}</p>
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
                {/* Sidebar Tabs */}
                <div className="lg:w-64 flex-shrink-0">
                    <nav className="bg-white rounded-xl border border-gray-100 p-2 space-y-1">
                        <button
                            onClick={() => setActiveTab('api-key')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${activeTab === 'api-key'
                                ? 'bg-brand-50 text-brand-600 font-medium'
                                : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Key className="h-5 w-5" />
                            <span>{t('settings.apiKey.title')}</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('ui')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${activeTab === 'ui'
                                ? 'bg-brand-50 text-brand-600 font-medium'
                                : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Palette className="h-5 w-5" />
                            <span>{t('settings.ui.title')}</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('notifications')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${activeTab === 'notifications'
                                ? 'bg-brand-50 text-brand-600 font-medium'
                                : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Bell className="h-5 w-5" />
                            <span>{t('settings.notifications.title')}</span>
                        </button>
                        <Link
                            href="/dashboard/settings/change-password"
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
                        >
                            <Shield className="h-5 w-5" />
                            <span>Bảo mật & Mật khẩu</span>
                        </Link>
                    </nav>
                </div>

                {/* Content */}
                <div className="flex-1">
                    {/* API Key Settings */}
                    {activeTab === 'api-key' && (
                        <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-6">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                                    <Key className="h-5 w-5 text-brand-500" />
                                    {t('settings.apiKey.title')}
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    {t('settings.apiKey.description')}
                                </p>
                            </div>

                            {/* Source Selection */}
                            <div className="space-y-4">
                                <label className="block text-sm font-medium text-gray-700">
                                    {t('settings.apiKey.source')}
                                </label>

                                {/* System Key Option */}
                                <div
                                    onClick={() => setApiKeySource('system')}
                                    className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${apiKeySource === 'system'
                                        ? 'border-brand-500 bg-brand-50'
                                        : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                >
                                    <div className="flex items-start gap-4">
                                        <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${apiKeySource === 'system' ? 'bg-brand-100' : 'bg-gray-100'
                                            }`}>
                                            <Server className={`h-6 w-6 ${apiKeySource === 'system' ? 'text-brand-500' : 'text-gray-400'
                                                }`} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-gray-900">{t('settings.apiKey.system.title')}</h3>
                                                {apiKeySource === 'system' && (
                                                    <span className="px-2 py-0.5 bg-brand-100 text-brand-600 text-xs rounded-full font-medium">
                                                        {t('settings.apiKey.selected')}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-gray-500 mt-1">
                                                {t('settings.apiKey.system.description')}
                                            </p>
                                            <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                                                <span className="flex items-center gap-1">
                                                    <Shield className="h-3.5 w-3.5" />
                                                    {t('settings.apiKey.system.managedByAdmin')}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Zap className="h-3.5 w-3.5" />
                                                    {t('settings.apiKey.system.autoLoadBalancing')}
                                                </span>
                                            </div>
                                        </div>
                                        <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${apiKeySource === 'system' ? 'border-brand-500 bg-brand-500' : 'border-gray-300'
                                            }`}>
                                            {apiKeySource === 'system' && <Check className="h-3 w-3 text-white" />}
                                        </div>
                                    </div>
                                </div>

                                {/* Personal Key Option */}
                                <div
                                    onClick={() => setApiKeySource('personal')}
                                    className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${apiKeySource === 'personal'
                                        ? 'border-brand-500 bg-brand-50'
                                        : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                >
                                    <div className="flex items-start gap-4">
                                        <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${apiKeySource === 'personal' ? 'bg-brand-100' : 'bg-gray-100'
                                            }`}>
                                            <User className={`h-6 w-6 ${apiKeySource === 'personal' ? 'text-brand-500' : 'text-gray-400'
                                                }`} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-gray-900">{t('settings.apiKey.personal.title')}</h3>
                                                {apiKeySource === 'personal' && (
                                                    <span className="px-2 py-0.5 bg-brand-100 text-brand-600 text-xs rounded-full font-medium">
                                                        {t('settings.apiKey.selected')}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-gray-500 mt-1">
                                                {t('settings.apiKey.personal.description')}
                                            </p>

                                            {/* Display all personal keys */}
                                            {settings?.apiKeySettings.personalKeysInfo && (
                                                <div className="mt-3 space-y-2">
                                                    {/* Gemini Key */}
                                                    {settings.apiKeySettings.personalKeysInfo.gemini?.hasKey && (
                                                        <div className="p-2 bg-white rounded-lg border border-gray-200 flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded font-medium">Gemini</span>
                                                                <code className="bg-gray-100 px-2 py-0.5 rounded text-sm">{settings.apiKeySettings.personalKeysInfo.gemini.maskedKey}</code>
                                                                {settings.apiKeySettings.personalKeysInfo.gemini.status?.isValid ? (
                                                                    <CheckCircle className="h-4 w-4 text-emerald-500" />
                                                                ) : (
                                                                    <XCircle className="h-4 w-4 text-red-500" />
                                                                )}
                                                            </div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDeletePersonalKey('gemini');
                                                                }}
                                                                className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    )}
                                                    {/* OpenAI Key */}
                                                    {settings.apiKeySettings.personalKeysInfo.openai?.hasKey && (
                                                        <div className="p-2 bg-white rounded-lg border border-gray-200 flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded font-medium">OpenAI</span>
                                                                <code className="bg-gray-100 px-2 py-0.5 rounded text-sm">{settings.apiKeySettings.personalKeysInfo.openai.maskedKey}</code>
                                                                {settings.apiKeySettings.personalKeysInfo.openai.status?.isValid ? (
                                                                    <CheckCircle className="h-4 w-4 text-emerald-500" />
                                                                ) : (
                                                                    <XCircle className="h-4 w-4 text-red-500" />
                                                                )}
                                                            </div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDeletePersonalKey('openai');
                                                                }}
                                                                className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${apiKeySource === 'personal' ? 'border-brand-500 bg-brand-500' : 'border-gray-300'
                                            }`}>
                                            {apiKeySource === 'personal' && <Check className="h-3 w-3 text-white" />}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Personal Key Input */}
                            {apiKeySource === 'personal' && (
                                <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                                    <h3 className="font-medium text-gray-900">
                                        {t('settings.apiKey.personal.addKey')}
                                    </h3>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">{t('settings.apiKey.provider')}</label>
                                            <select
                                                value={personalProvider}
                                                onChange={(e) => setPersonalProvider(e.target.value as any)}
                                                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                                            >
                                                <option value="gemini">Google Gemini</option>
                                                <option value="openai">OpenAI</option>
                                                {/* <option value="anthropic">Anthropic</option>
                                                <option value="other">{t('common.other')}</option> */}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">{t('settings.apiKey.apiKeyLabel')}</label>
                                        <div className="relative">
                                            <input
                                                type={showKey ? 'text' : 'password'}
                                                value={personalApiKey}
                                                onChange={(e) => {
                                                    setPersonalApiKey(e.target.value);
                                                    setValidationResult(null);
                                                }}
                                                placeholder={t('settings.apiKey.enterKey')}
                                                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 pr-24"
                                            />
                                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowKey(!showKey)}
                                                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                                                >
                                                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleValidateKey}
                                                    disabled={!personalApiKey || validating}
                                                    className="p-2 text-blue-600 hover:text-blue-800 disabled:opacity-50 rounded-lg hover:bg-blue-50"
                                                    title={t('settings.apiKey.validateKey')}
                                                >
                                                    {validating ? (
                                                        <RefreshCw className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <CheckCircle className="h-4 w-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                        {validationResult && (
                                            <p className={`mt-2 text-sm flex items-center gap-1.5 ${validationResult.isValid ? 'text-emerald-600' : 'text-red-600'
                                                }`}>
                                                {validationResult.isValid ? (
                                                    <>
                                                        <CheckCircle className="h-4 w-4" />
                                                        {t('settings.apiKey.keyValid')} Model: {validationResult.model}, Response: {validationResult.responseTime}ms
                                                    </>
                                                ) : (
                                                    <>
                                                        <XCircle className="h-4 w-4" />
                                                        {validationResult.error}
                                                    </>
                                                )}
                                            </p>
                                        )}
                                    </div>

                                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                                        <div className="flex items-start gap-2">
                                            <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                            <div className="text-sm text-amber-700">
                                                <p className="font-medium">{t('settings.apiKey.warnings.title')}</p>
                                                <ul className="list-disc list-inside mt-1 space-y-0.5">
                                                    <li>{t('settings.apiKey.warnings.encrypted')}</li>
                                                    <li>{t('settings.apiKey.warnings.responsible')}</li>
                                                    <li>{t('settings.apiKey.warnings.getKey')} <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="underline">Google AI Studio</a></li>
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Save Button */}
                            <div className="flex justify-end pt-4 border-t border-gray-100">
                                <button
                                    onClick={handleSaveApiKeySettings}
                                    disabled={saving}
                                    className="px-6 py-2.5 bg-brand-500 text-white rounded-xl hover:bg-brand-600 disabled:opacity-50 transition-colors font-medium"
                                >
                                    {saving ? t('settings.saving') : t('settings.saveChanges')}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* UI Settings */}
                    {activeTab === 'ui' && (
                        <UISettingsPanel
                            settings={settings}
                            loadSettings={loadSettings}
                            showAlert={showAlert}
                            t={t}
                        />
                    )}

                    {/* Notification Settings */}
                    {activeTab === 'notifications' && (
                        <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-6">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                                    <Bell className="h-5 w-5 text-brand-500" />
                                    {t('settings.notifications.title')}
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    {t('settings.notifications.description')}
                                </p>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-gray-900">{t('settings.notifications.email')}</p>
                                        <p className="text-sm text-gray-500">{t('settings.notifications.emailDesc')}</p>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={settings?.notificationSettings.email ?? true}
                                            onChange={async (e) => {
                                                try {
                                                    await settingsService.updateNotificationSettings({ email: e.target.checked });
                                                    loadSettings();
                                                } catch (error: any) {
                                                    showAlert(t('common.error'), error.message, 'error');
                                                }
                                            }}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                                    </label>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-gray-900">{t('settings.notifications.browser')}</p>
                                        <p className="text-sm text-gray-500">{t('settings.notifications.browserDesc')}</p>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={settings?.notificationSettings.browser ?? true}
                                            onChange={async (e) => {
                                                try {
                                                    await settingsService.updateNotificationSettings({ browser: e.target.checked });
                                                    loadSettings();
                                                } catch (error: any) {
                                                    showAlert(t('common.error'), error.message, 'error');
                                                }
                                            }}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                                    </label>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-gray-900">{t('settings.notifications.usageAlerts')}</p>
                                        <p className="text-sm text-gray-500">{t('settings.notifications.usageAlertsDesc')}</p>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={settings?.notificationSettings.usageAlerts ?? true}
                                            onChange={async (e) => {
                                                try {
                                                    await settingsService.updateNotificationSettings({ usageAlerts: e.target.checked });
                                                    loadSettings();
                                                } catch (error: any) {
                                                    showAlert(t('common.error'), error.message, 'error');
                                                }
                                            }}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Alert Dialog */}
            <AlertDialog
                isOpen={alertDialog.isOpen}
                onClose={() => setAlertDialog({ ...alertDialog, isOpen: false })}
                title={alertDialog.title}
                message={alertDialog.message}
                type={alertDialog.type}
                closeText={t('common.close')}
            />

            {/* Confirm Dialog */}
            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                onClose={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
                onConfirm={confirmDialog.onConfirm}
                title={confirmDialog.title}
                message={confirmDialog.message}
                type={confirmDialog.type}
            />
        </div>
    );
}
