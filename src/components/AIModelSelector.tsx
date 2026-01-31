/**
 * AI Model Selector Component
 * Cho phép user chọn AI model (Gemini/ChatGPT)
 * Chỉ hiển thị model nếu user có API key tương ứng
 */

'use client';

import { useState, useEffect } from 'react';
import { ChevronDown, Sparkles, Zap, Crown, Check, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/helpers';
import { ModelInfo, AVAILABLE_CHAT_MODELS, AVAILABLE_IMAGE_MODELS, AIProvider } from '@/types';
import { userService } from '@/services';

// Provider icons mapping
const ProviderIcon = ({ provider, className }: { provider: AIProvider; className?: string }) => {
    if (provider === 'openai') {
        return (
            <svg className={className} viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" />
            </svg>
        );
    }

    // Gemini icon
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
        </svg>
    );
};

interface AIModelSelectorProps {
    type?: 'chat' | 'image';
    selectedModel: string;
    onSelectModel: (modelId: string) => void;
    userTier?: 'free' | 'pro' | 'enterprise';
    disabled?: boolean;
    className?: string;
}

export function AIModelSelector({
    type = 'chat',
    selectedModel,
    onSelectModel,
    userTier = 'free',
    disabled = false,
    className,
}: AIModelSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [availableProviders, setAvailableProviders] = useState<{
        gemini: boolean;
        openai: boolean;
    }>({ gemini: true, openai: false });
    const [loadingProviders, setLoadingProviders] = useState(true);

    // Fetch available providers on mount
    useEffect(() => {
        const fetchProviders = async () => {
            try {
                const response = await userService.getAvailableProviders();
                if (response.data?.providers) {
                    setAvailableProviders(response.data.providers);
                }
            } catch (error) {
                console.error('Error fetching available providers:', error);
                // Default to only Gemini if error
                setAvailableProviders({ gemini: true, openai: false });
            } finally {
                setLoadingProviders(false);
            }
        };
        fetchProviders();
    }, []);

    const allModels = type === 'chat' ? AVAILABLE_CHAT_MODELS : AVAILABLE_IMAGE_MODELS;

    // Filter models based on available providers
    const models = allModels.filter(model => {
        if (model.provider === 'gemini') return availableProviders.gemini;
        if (model.provider === 'openai') return availableProviders.openai;
        return true;
    });

    const currentModel = models.find(m => m.id === selectedModel) || models[0];

    const canUseModel = (model: ModelInfo) => {
        if (model.tier === 'free') return true;
        if (model.tier === 'pro' && (userTier === 'pro' || userTier === 'enterprise')) return true;
        if (model.tier === 'enterprise' && userTier === 'enterprise') return true;
        return false;
    };

    const getTierIcon = (tier: string) => {
        switch (tier) {
            case 'pro':
                return <Crown className="h-3 w-3 text-amber-500" />;
            case 'enterprise':
                return <Sparkles className="h-3 w-3 text-purple-500" />;
            default:
                return <Zap className="h-3 w-3 text-emerald-500" />;
        }
    };

    const getTierBadge = (tier: string) => {
        switch (tier) {
            case 'pro':
                return (
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-amber-100 text-amber-700 rounded">
                        PRO
                    </span>
                );
            case 'enterprise':
                return (
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-purple-100 text-purple-700 rounded">
                        ENT
                    </span>
                );
            default:
                return null;
        }
    };

    // Group models by provider
    const groupedModels = models.reduce((acc, model) => {
        if (!acc[model.provider]) {
            acc[model.provider] = [];
        }
        acc[model.provider].push(model);
        return acc;
    }, {} as Record<AIProvider, ModelInfo[]>);

    // Check if no models available
    const noModelsAvailable = models.length === 0;

    // Get unavailable providers for messaging
    const unavailableProviders: AIProvider[] = [];
    if (!availableProviders.gemini) unavailableProviders.push('gemini');
    if (!availableProviders.openai) unavailableProviders.push('openai');

    return (
        <div className={cn('relative', className)}>
            {/* Selected Model Button */}
            <button
                type="button"
                onClick={() => !disabled && !loadingProviders && setIsOpen(!isOpen)}
                disabled={disabled || loadingProviders || noModelsAvailable}
                className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg border transition-all',
                    'bg-white hover:bg-gray-50',
                    isOpen ? 'border-brand-500 ring-2 ring-brand-100' : 'border-gray-200',
                    (disabled || loadingProviders || noModelsAvailable) && 'opacity-50 cursor-not-allowed'
                )}
            >
                {loadingProviders ? (
                    <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-brand-500" />
                        <span className="text-sm text-gray-500">Đang tải...</span>
                    </>
                ) : noModelsAvailable ? (
                    <>
                        <AlertCircle className="h-4 w-4 text-amber-500" />
                        <span className="text-sm text-amber-600">Chưa có API key</span>
                    </>
                ) : (
                    <>
                        <ProviderIcon provider={currentModel.provider} className="h-4 w-4" />
                        <span className="text-sm font-medium text-gray-900">{currentModel.name}</span>
                        {getTierIcon(currentModel.tier)}
                        <ChevronDown className={cn(
                            'h-4 w-4 text-gray-400 transition-transform',
                            isOpen && 'rotate-180'
                        )} />
                    </>
                )}
            </button>

            {/* Dropdown */}
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-10"
                        onClick={() => setIsOpen(false)}
                    />

                    {/* Menu */}
                    <div className="absolute z-20 mt-2 w-80 bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden">
                        {Object.entries(groupedModels).map(([provider, providerModels]) => (
                            <div key={provider}>
                                {/* Provider Header */}
                                <div className="px-3 py-2 bg-gray-50 border-b border-gray-100">
                                    <div className="flex items-center gap-2">
                                        <ProviderIcon provider={provider as AIProvider} className="h-4 w-4 text-gray-600" />
                                        <span className="text-xs font-semibold text-gray-600 uppercase">
                                            {provider === 'openai' ? 'OpenAI' : 'Google Gemini'}
                                        </span>
                                    </div>
                                </div>

                                {/* Models */}
                                <div className="py-1">
                                    {providerModels.map((model) => {
                                        const isSelected = model.id === selectedModel;
                                        const canUse = canUseModel(model);

                                        return (
                                            <button
                                                key={model.id}
                                                type="button"
                                                onClick={() => {
                                                    if (canUse) {
                                                        onSelectModel(model.id);
                                                        setIsOpen(false);
                                                    }
                                                }}
                                                disabled={!canUse}
                                                className={cn(
                                                    'w-full px-3 py-2 text-left transition-colors',
                                                    isSelected ? 'bg-brand-50' : 'hover:bg-gray-50',
                                                    !canUse && 'opacity-50 cursor-not-allowed'
                                                )}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <span className={cn(
                                                            'text-sm font-medium',
                                                            isSelected ? 'text-brand-600' : 'text-gray-900'
                                                        )}>
                                                            {model.name}
                                                        </span>
                                                        {getTierBadge(model.tier)}
                                                    </div>
                                                    {isSelected && (
                                                        <Check className="h-4 w-4 text-brand-500" />
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-500 mt-0.5">
                                                    {model.description}
                                                </p>
                                                {!canUse && (
                                                    <p className="text-xs text-amber-600 mt-1">
                                                        Yêu cầu gói {model.tier === 'pro' ? 'Pro' : 'Enterprise'}
                                                    </p>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}

                        {/* Show unavailable providers */}
                        {unavailableProviders.map(provider => (
                            <div key={`unavailable-${provider}`}>
                                <div className="px-3 py-2 bg-gray-100 border-b border-gray-100">
                                    <div className="flex items-center gap-2">
                                        <ProviderIcon provider={provider} className="h-4 w-4 text-gray-400" />
                                        <span className="text-xs font-semibold text-gray-400 uppercase">
                                            {provider === 'openai' ? 'OpenAI' : 'Google Gemini'}
                                        </span>
                                        <span className="text-[10px] px-1.5 py-0.5 bg-gray-200 text-gray-500 rounded">
                                            Chưa có key
                                        </span>
                                    </div>
                                </div>
                                <div className="px-3 py-3 text-center">
                                    <AlertCircle className="h-5 w-5 text-amber-400 mx-auto mb-1" />
                                    <p className="text-xs text-gray-500">
                                        Thêm API key {provider === 'openai' ? 'OpenAI' : 'Gemini'} trong
                                    </p>
                                    <a
                                        href="/dashboard/settings"
                                        className="text-xs text-brand-500 hover:underline"
                                        onClick={() => setIsOpen(false)}
                                    >
                                        Cài đặt → API Keys
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

export default AIModelSelector;
