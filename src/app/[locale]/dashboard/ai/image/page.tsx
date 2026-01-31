/**
 * AI Image Generation Page
 * Trang tạo hình ảnh bằng AI - Optimized UI
 */

'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import {
    Image as ImageIcon,
    Download,
    Loader2,
    Wand2,
    ChevronDown,
    Check,
    X,
    ZoomIn,
    Save,
    Sparkles,
    Info
} from 'lucide-react';
import toast from 'react-hot-toast';

import { aiService, userService } from '@/services';
import { GeneratedImage } from '@/types';
import { Button, Textarea } from '@/components';
import { useUsage } from '@/contexts';
import { cn } from '@/utils/helpers';

// Hook to close dropdown when clicking outside
const useClickOutside = (ref: React.RefObject<HTMLElement>, callback: () => void) => {
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                callback();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [ref, callback]);
};

const STYLE_KEYS = [
    { value: 'realistic', key: 'realistic', icon: '📷' },
    { value: 'cartoon', key: 'cartoon', icon: '🎨' },
    { value: 'anime', key: 'anime', icon: '🎌' },
    { value: 'oil-painting', key: 'oilPainting', icon: '🖼️' },
    { value: 'watercolor', key: 'watercolor', icon: '💧' },
    { value: '3d-render', key: '3dRender', icon: '🎮' },
];

const SIZES = [
    { value: '256x256', label: '256×256', desc: 'Nhỏ' },
    { value: '512x512', label: '512×512', desc: 'Chuẩn' },
    { value: '1024x1024', label: '1024×1024', desc: 'HD' },
    { value: '1024x1792', label: '1024×1792', desc: 'Portrait' },
    { value: '1792x1024', label: '1792×1024', desc: 'Landscape' },
];

const AI_MODELS = [
    { value: 'gemini-2.5-flash-image', label: 'Gemini Nano Banana', provider: 'gemini', description: 'Tạo ảnh chất lượng cao với Gemini 2.5' },
    { value: 'gemini-2.0-flash-exp-image-generation', label: 'Gemini Image 2.0', provider: 'gemini', description: 'Tạo ảnh nhanh với Gemini 2.0' },
    { value: 'imagen-4.0-fast-generate-001', label: 'Imagen 4 Fast', provider: 'gemini', description: 'Tạo ảnh siêu nhanh với Imagen 4' },
    { value: 'imagen-4.0-generate-001', label: 'Imagen 4', provider: 'gemini', description: 'Tạo ảnh chất lượng cao với Imagen 4' },
    { value: 'dall-e-3', label: 'DALL-E 3', provider: 'openai', description: 'Mô hình tạo ảnh tốt nhất của OpenAI', tier: 'pro' },
    { value: 'dall-e-2', label: 'DALL-E 2', provider: 'openai', description: 'Tạo ảnh cơ bản, hỗ trợ edit', tier: 'free' },
];

export default function ImageGenerationPage() {
    const t = useTranslations();
    const modelDropdownRef = useRef<HTMLDivElement>(null);
    const { decrementImageUsage, refreshUsage, imageUsage } = useUsage();

    const [prompt, setPrompt] = useState('');
    const [style, setStyle] = useState('realistic');
    const [size, setSize] = useState('512x512');
    const [aiModel, setAiModel] = useState('gemini-2.5-flash-image');
    const [showModelDropdown, setShowModelDropdown] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
    const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
    const [savingImageId, setSavingImageId] = useState<string | null>(null);

    // Available providers state
    const [availableProviders, setAvailableProviders] = useState<{
        gemini: boolean;
        openai: boolean;
        source: 'system' | 'personal';
    }>({ gemini: true, openai: false, source: 'system' });
    const [loadingProviders, setLoadingProviders] = useState(true);

    // Close dropdown when clicking outside
    useClickOutside(modelDropdownRef as React.RefObject<HTMLElement>, () => setShowModelDropdown(false));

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
                setAvailableProviders({ gemini: true, openai: false, source: 'system' });
            } finally {
                setLoadingProviders(false);
            }
        };
        fetchProviders();
    }, []);

    // Filter models based on available providers
    const filteredModels = useMemo(() => AI_MODELS.filter(model => {
        if (model.provider === 'gemini') return availableProviders.gemini;
        if (model.provider === 'openai') return availableProviders.openai;
        return true;
    }), [availableProviders]);

    // Current selected model info
    const currentModel = useMemo(() =>
        filteredModels.find(m => m.value === aiModel) || AI_MODELS.find(m => m.value === aiModel),
        [filteredModels, aiModel]);

    const generateImage = useCallback(async () => {
        if (!prompt.trim()) {
            toast.error(t('image.emptyPrompt'));
            return;
        }

        setIsGenerating(true);

        try {
            const image = await aiService.generateImage({
                prompt,
                style,
                size,
                model: aiModel,
            });

            setGeneratedImages((prev) => [image, ...prev]);
            decrementImageUsage(1);
            refreshUsage();
            toast.success(t('image.generateSuccess'));
        } catch (error: any) {
            const axiosError = error as { response?: { data?: { error?: { code?: string; message?: string; data?: { used: number; limit: number; plan: string } } } } };
            if (axiosError?.response?.data?.error?.code === 'IMAGE_QUOTA_EXCEEDED') {
                const quotaData = axiosError.response.data.error.data;
                const errorMsg = axiosError.response.data.error.message || t('image.quota.exceeded');

                toast((toastInstance) => (
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <span className="text-red-500">⚠️</span>
                            <span className="font-medium">{errorMsg}</span>
                        </div>
                        {quotaData && (
                            <div className="text-sm text-gray-600">
                                {t('image.quota.remaining', { count: quotaData.limit - quotaData.used })}
                            </div>
                        )}
                        <div className="flex gap-2 mt-2">
                            <button
                                onClick={() => {
                                    toast.dismiss(toastInstance.id);
                                    window.location.href = '/dashboard/billing';
                                }}
                                className="px-3 py-1 bg-brand-500 text-white text-sm rounded-md hover:bg-brand-600"
                            >
                                {t('image.quota.upgradeMessage')}
                            </button>
                            <button
                                onClick={() => {
                                    toast.dismiss(toastInstance.id);
                                    window.location.href = '/dashboard/settings';
                                }}
                                className="px-3 py-1 bg-dark-100 text-dark-700 text-sm rounded-md hover:bg-dark-200"
                            >
                                {t('settings.personalApiKey')}
                            </button>
                        </div>
                    </div>
                ), { duration: 10000 });
            } else {
                toast.error(error.message || t('image.generateError'));
            }
        } finally {
            setIsGenerating(false);
        }
    }, [prompt, style, size, aiModel, t, decrementImageUsage, refreshUsage]);

    const downloadImage = useCallback(async (image: GeneratedImage) => {
        const imageUrl = image.url || image.resultUrl || '';
        if (!imageUrl) {
            toast.error(t('image.downloadError'));
            return;
        }
        try {
            const blob = await aiService.proxyDownloadImage(imageUrl);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ai-image-${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success(t('image.downloadSuccess'));
        } catch (error) {
            try {
                const response = await fetch(imageUrl);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `ai-image-${Date.now()}.png`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast.success(t('image.downloadSuccess'));
            } catch {
                toast.error(t('image.downloadError'));
            }
        }
    }, [t]);

    const saveImageToHistory = useCallback(async (image: GeneratedImage) => {
        const imageUrl = image.url || image.resultUrl || '';
        if (!imageUrl) {
            toast.error(t('image.saveError'));
            return;
        }

        setSavingImageId(image._id);
        try {
            const savedImage = await aiService.saveImage({
                prompt: image.prompt,
                config: image.config,
                resultUrl: imageUrl,
            });

            setGeneratedImages((prev) =>
                prev.map((img) =>
                    img._id === image._id
                        ? { ...img, _id: savedImage._id, isSaved: true }
                        : img
                )
            );

            // Update selected image if it's the one being saved
            setSelectedImage((prev) =>
                prev && prev._id === image._id
                    ? { ...prev, _id: savedImage._id, isSaved: true }
                    : prev
            );

            toast.success(t('image.saveSuccess'));
        } catch (error: any) {
            toast.error(error.message || t('image.saveError'));
        } finally {
            setSavingImageId(null);
        }
    }, [t]);

    // Handle keyboard shortcut
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && prompt.trim() && !isGenerating) {
                generateImage();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [generateImage, prompt, isGenerating]);

    return (
        <div className="min-h-screen bg-gray-50/50 p-4 md:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-dark-900">{t('image.title')}</h1>
                        <p className="mt-1 text-dark-500">{t('image.description')}</p>
                    </div>
                    {/* Quota indicator */}
                    {imageUsage && (
                        <div className={cn(
                            "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium",
                            imageUsage.remaining <= 0
                                ? "bg-red-100 text-red-700"
                                : imageUsage.remaining <= 5
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-green-100 text-green-700"
                        )}>
                            <Sparkles className="h-4 w-4" />
                            <span>{t('image.quota.remaining', { count: imageUsage.remaining })}</span>
                        </div>
                    )}
                </div>

                <div className="grid gap-6 lg:grid-cols-5">
                    {/* Form - 2 columns */}
                    <div className="lg:col-span-2">
                        <div className="sticky top-24 rounded-2xl border border-dark-200 bg-white p-5 shadow-sm">
                            <div className="space-y-5">
                                {/* AI Model Selection */}
                                <div>
                                    <label className="mb-2 flex items-center gap-2 text-sm font-medium text-dark-700">
                                        <Sparkles className="h-4 w-4 text-brand-500" />
                                        {t('image.model')}
                                    </label>
                                    <div className="relative" ref={modelDropdownRef}>
                                        <button
                                            onClick={() => setShowModelDropdown(!showModelDropdown)}
                                            disabled={loadingProviders}
                                            className={cn(
                                                "flex w-full items-center justify-between rounded-xl border bg-white px-4 py-3 text-left transition-all",
                                                showModelDropdown
                                                    ? "border-brand-500 ring-2 ring-brand-500/20"
                                                    : "border-dark-200 hover:border-brand-300",
                                                loadingProviders && "opacity-50 cursor-not-allowed"
                                            )}
                                        >
                                            <div className="flex-1 min-w-0">
                                                {loadingProviders ? (
                                                    <div className="flex items-center gap-2 text-dark-500">
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                        <span>{t('common.loading')}</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <div className="flex items-center gap-2 font-medium text-dark-900">
                                                            <span className="truncate">{currentModel?.label}</span>
                                                            <span className={cn(
                                                                "shrink-0 rounded px-1.5 py-0.5 text-xs font-medium",
                                                                currentModel?.provider === 'openai'
                                                                    ? 'bg-green-100 text-green-700'
                                                                    : 'bg-blue-100 text-blue-700'
                                                            )}>
                                                                {currentModel?.provider === 'openai' ? 'OpenAI' : 'Google'}
                                                            </span>
                                                            {currentModel?.tier === 'pro' && (
                                                                <span className="shrink-0 rounded bg-gradient-to-r from-amber-500 to-orange-500 px-1.5 py-0.5 text-xs font-medium text-white">
                                                                    PRO
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="mt-0.5 truncate text-sm text-dark-500">
                                                            {currentModel?.description}
                                                        </p>
                                                    </>
                                                )}
                                            </div>
                                            <ChevronDown className={cn(
                                                "ml-2 h-5 w-5 shrink-0 text-dark-400 transition-transform",
                                                showModelDropdown && "rotate-180"
                                            )} />
                                        </button>

                                        {showModelDropdown && (
                                            <div className="absolute z-20 mt-2 w-full rounded-xl border border-dark-200 bg-white shadow-lg overflow-hidden">
                                                {/* Gemini Models */}
                                                {availableProviders.gemini && (
                                                    <>
                                                        <div className="border-b border-dark-100 bg-dark-50 px-3 py-2">
                                                            <span className="text-xs font-semibold uppercase text-dark-500">Google Gemini</span>
                                                        </div>
                                                        {filteredModels.filter(m => m.provider === 'gemini').map((model) => (
                                                            <button
                                                                key={model.value}
                                                                onClick={() => {
                                                                    setAiModel(model.value);
                                                                    setShowModelDropdown(false);
                                                                }}
                                                                className={cn(
                                                                    "flex w-full items-center justify-between px-4 py-3 text-left transition-colors",
                                                                    aiModel === model.value ? "bg-brand-50" : "hover:bg-dark-50"
                                                                )}
                                                            >
                                                                <div className="flex-1">
                                                                    <div className="flex items-center gap-2 font-medium text-dark-900">
                                                                        {model.label}
                                                                        <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-medium text-blue-700">Google</span>
                                                                    </div>
                                                                    <p className="text-sm text-dark-500">{model.description}</p>
                                                                </div>
                                                                {aiModel === model.value && (
                                                                    <Check className="h-5 w-5 text-brand-500" />
                                                                )}
                                                            </button>
                                                        ))}
                                                    </>
                                                )}

                                                {/* OpenAI Models */}
                                                {availableProviders.openai && (
                                                    <>
                                                        <div className="border-b border-t border-dark-100 bg-dark-50 px-3 py-2">
                                                            <span className="text-xs font-semibold uppercase text-dark-500">OpenAI DALL-E</span>
                                                        </div>
                                                        {filteredModels.filter(m => m.provider === 'openai').map((model) => (
                                                            <button
                                                                key={model.value}
                                                                onClick={() => {
                                                                    setAiModel(model.value);
                                                                    setShowModelDropdown(false);
                                                                }}
                                                                className={cn(
                                                                    "flex w-full items-center justify-between px-4 py-3 text-left transition-colors",
                                                                    aiModel === model.value ? "bg-brand-50" : "hover:bg-dark-50"
                                                                )}
                                                            >
                                                                <div className="flex-1">
                                                                    <div className="flex items-center gap-2 font-medium text-dark-900">
                                                                        {model.label}
                                                                        <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs font-medium text-green-700">OpenAI</span>
                                                                        {model.tier === 'pro' && (
                                                                            <span className="rounded bg-gradient-to-r from-amber-500 to-orange-500 px-1.5 py-0.5 text-xs font-medium text-white">PRO</span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-sm text-dark-500">{model.description}</p>
                                                                </div>
                                                                {aiModel === model.value && (
                                                                    <Check className="h-5 w-5 text-brand-500" />
                                                                )}
                                                            </button>
                                                        ))}
                                                    </>
                                                )}

                                                {!availableProviders.gemini && !availableProviders.openai && (
                                                    <div className="px-4 py-6 text-center text-sm text-dark-500">
                                                        <Info className="mx-auto h-8 w-8 text-dark-300 mb-2" />
                                                        <p>{t('image.noProviders')}</p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Prompt */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-dark-700">
                                        {t('image.prompt')}
                                    </label>
                                    <Textarea
                                        value={prompt}
                                        onChange={(e) => setPrompt(e.target.value)}
                                        placeholder={t('image.promptPlaceholder')}
                                        rows={4}
                                        className="resize-none"
                                    />
                                    <p className="mt-1.5 text-xs text-dark-400">
                                        💡 {t('image.promptTip')}
                                    </p>
                                </div>

                                {/* Style */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-dark-700">
                                        {t('image.style')}
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {STYLE_KEYS.map((s) => (
                                            <button
                                                key={s.value}
                                                onClick={() => setStyle(s.value)}
                                                className={cn(
                                                    "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all",
                                                    style === s.value
                                                        ? 'border-brand-500 bg-brand-50 text-brand-600 ring-1 ring-brand-500/20'
                                                        : 'border-dark-200 text-dark-600 hover:border-dark-300 hover:bg-dark-50'
                                                )}
                                            >
                                                <span>{s.icon}</span>
                                                <span>{t(`image.styles.${s.key}`)}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Size */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-dark-700">
                                        {t('image.size')}
                                        <span className="ml-2 text-xs font-normal text-dark-500">
                                            {t('common.selected')}: {size}
                                        </span>
                                    </label>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                        {SIZES.map((s) => (
                                            <button
                                                key={s.value}
                                                onClick={() => setSize(s.value)}
                                                className={cn(
                                                    "relative flex flex-col items-center rounded-xl border px-2 py-2.5 text-center transition-all",
                                                    size === s.value
                                                        ? 'border-brand-500 bg-brand-50 text-brand-600 ring-1 ring-brand-500/20'
                                                        : 'border-dark-200 text-dark-600 hover:border-dark-300 hover:bg-dark-50'
                                                )}
                                            >
                                                {size === s.value && (
                                                    <Check className="absolute top-1 right-1 h-4 w-4 text-brand-600" />
                                                )}
                                                <span className="text-sm font-medium">{s.label}</span>
                                                <span className="text-xs text-dark-400">({s.desc})</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Generate Button */}
                                <Button
                                    className="w-full gap-2"
                                    size="lg"
                                    onClick={generateImage}
                                    disabled={!prompt.trim() || isGenerating}
                                    isLoading={isGenerating}
                                >
                                    <Wand2 className="h-5 w-5" />
                                    {isGenerating ? t('image.generating') : t('image.generate')}
                                </Button>

                                {/* Keyboard shortcut hint */}
                                <p className="text-center text-xs text-dark-400">
                                    {t('image.keyboardShortcut')}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Generated Images - 3 columns */}
                    <div className="lg:col-span-3">
                        <div className="rounded-2xl border border-dark-200 bg-white p-5 shadow-sm min-h-[500px]">
                            <h3 className="mb-4 flex items-center gap-2 font-semibold text-dark-900">
                                <ImageIcon className="h-5 w-5 text-brand-500" />
                                {t('image.generated')}
                                {generatedImages.length > 0 && (
                                    <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-600">
                                        {generatedImages.length}
                                    </span>
                                )}
                            </h3>

                            {/* Loading State */}
                            {isGenerating && (
                                <div className="mb-4 flex items-center gap-3 rounded-xl bg-gradient-to-r from-brand-50 to-purple-50 p-4 border border-brand-100">
                                    <div className="relative">
                                        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                                        <div className="absolute inset-0 animate-ping">
                                            <Sparkles className="h-6 w-6 text-brand-300" />
                                        </div>
                                    </div>
                                    <div>
                                        <p className="font-medium text-brand-700">{t('image.generating')}</p>
                                        <p className="text-sm text-brand-500">{t('image.generatingDesc')}</p>
                                    </div>
                                </div>
                            )}

                            {generatedImages.length > 0 ? (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {generatedImages.map((image) => (
                                        <div
                                            key={image._id}
                                            className="group relative overflow-hidden rounded-xl border border-dark-200 bg-dark-50 cursor-pointer transition-all hover:shadow-lg hover:border-brand-300"
                                            onClick={() => setSelectedImage(image)}
                                        >
                                            <div className="aspect-square">
                                                <img
                                                    src={image.url || image.resultUrl || ''}
                                                    alt={image.prompt}
                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                    loading="lazy"
                                                />
                                            </div>

                                            {/* Zoom overlay */}
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                                                <div className="rounded-full bg-white/20 p-3 backdrop-blur-sm">
                                                    <ZoomIn className="h-8 w-8 text-white" />
                                                </div>
                                            </div>

                                            {/* Bottom info overlay */}
                                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-4 opacity-0 transition-opacity group-hover:opacity-100">
                                                <p className="mb-3 line-clamp-2 text-sm text-white">
                                                    {image.prompt}
                                                </p>
                                                <div className="flex gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant={image.isSaved ? 'primary' : 'secondary'}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (!image.isSaved) {
                                                                saveImageToHistory(image);
                                                            }
                                                        }}
                                                        disabled={image.isSaved || savingImageId === image._id}
                                                        className="flex-1"
                                                    >
                                                        {savingImageId === image._id ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                        ) : (
                                                            <>
                                                                <Save className="mr-1 h-4 w-4" />
                                                                {image.isSaved ? t('image.saved') : t('common.save')}
                                                            </>
                                                        )}
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="secondary"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            downloadImage(image);
                                                        }}
                                                        className="flex-1"
                                                    >
                                                        <Download className="mr-1 h-4 w-4" />
                                                        {t('common.download')}
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Saved badge */}
                                            {image.isSaved && (
                                                <div className="absolute top-2 right-2 rounded-full bg-green-500 p-1.5 shadow-lg">
                                                    <Check className="h-3 w-3 text-white" />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex h-80 flex-col items-center justify-center rounded-xl border-2 border-dashed border-dark-200 bg-dark-50/50 text-center">
                                    <div className="rounded-full bg-dark-100 p-4 mb-4">
                                        <ImageIcon className="h-10 w-10 text-dark-400" />
                                    </div>
                                    <p className="font-medium text-dark-900">{t('image.noImages')}</p>
                                    <p className="mt-1 text-sm text-dark-500 max-w-xs">
                                        {t('image.noImageHint')}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Image Lightbox Modal */}
            {selectedImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm"
                    onClick={() => setSelectedImage(null)}
                >
                    <button
                        onClick={() => setSelectedImage(null)}
                        className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
                        aria-label={t('common.close')}
                    >
                        <X className="h-6 w-6" />
                    </button>

                    <div
                        className="relative flex max-h-[90vh] max-w-[90vw] flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={selectedImage.url || selectedImage.resultUrl || ''}
                            alt={selectedImage.prompt}
                            className="max-h-[75vh] max-w-full rounded-xl object-contain shadow-2xl"
                        />

                        <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl bg-white/10 p-4 backdrop-blur-md">
                            <p className="flex-1 text-sm text-white line-clamp-2">
                                {selectedImage.prompt}
                            </p>
                            <div className="flex gap-2 shrink-0">
                                <Button
                                    size="sm"
                                    variant={selectedImage.isSaved ? 'primary' : 'secondary'}
                                    onClick={() => {
                                        if (!selectedImage.isSaved) {
                                            saveImageToHistory(selectedImage);
                                        }
                                    }}
                                    disabled={selectedImage.isSaved || savingImageId === selectedImage._id}
                                >
                                    {savingImageId === selectedImage._id ? (
                                        <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                                    ) : (
                                        <Save className="mr-1 h-4 w-4" />
                                    )}
                                    {selectedImage.isSaved ? t('image.saved') : t('image.saveToHistory')}
                                </Button>
                                <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => downloadImage(selectedImage)}
                                >
                                    <Download className="mr-1 h-4 w-4" />
                                    {t('common.download')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
