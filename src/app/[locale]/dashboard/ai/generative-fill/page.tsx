/**
 * Generative Fill Page
 * Trang chỉnh sửa ảnh AI nâng cao
 */

'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import {
    Backdrop,
    CircularProgress,
    Box,
    Typography,
    Dialog,
    DialogContent,
    IconButton,
} from '@mui/material';
import {
    Sparkles,
    Image as ImageIcon,
    Shirt,
    Layers,
    Scissors,
    CreditCard,
    Baby,
    RefreshCw,
    User,
    TrendingUp,
    Upload,
    X,
    Download,
    Loader2,
    ChevronDown,
    Check,
    Save,
    Trash2,
    RotateCcw,
    Zap,
    ArrowLeftRight,
    Eye,
    EyeOff,
    Wand2,
    Palette,
    Camera,
    Brush,
    Sparkle,
    Star,
    Heart,
    Sun,
    Moon,
    Menu,
    Settings,
    ChevronLeft,
    PanelRightOpen,
    PanelLeftOpen,
} from 'lucide-react';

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

function kebabToCamel(s: string): string {
    if (!s?.trim()) return '';
    return s.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

import toast from 'react-hot-toast';

import { aiService, userService } from '@/services';
import { Button, BackgroundReplaceOptions, AdvancedOptions, GenerativeFillOptions, GenerativeFillAIAssistant, OutfitChangeOptions, HairstyleChangeOptions, IDPhotoEditOptions, BabyStudioOptions, PhotoRestoreOptions, PoseStudioOptions, TrendAIOptions } from '@/components';
import { AVAILABLE_IMAGE_MODELS, AIProvider } from '@/types';
import { useUsage } from '@/contexts';

// Type definition
interface GenerativeFillFeature {
    type: string;
    name: string;
    nameVi: string;
    description: string;
    descriptionVi: string;
    icon: string;
    requiresReference: boolean;
    internalComponents?: { value: string; labelVi: string; labelEn: string; order?: number }[];
}

// Icon mapping - supports all available icons from the model
const FEATURE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
    'sparkles': Sparkles,
    'image': ImageIcon,
    'shirt': Shirt,
    'layers': Layers,
    'scissors': Scissors,
    'id-card': CreditCard,
    'credit-card': CreditCard, // Support both formats
    'baby': Baby,
    'refresh': RefreshCw,
    'refresh-cw': RefreshCw, // Support both formats
    'user': User,
    'trending': TrendingUp,
    'trending-up': TrendingUp, // Support both formats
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

const ASPECT_RATIOS = [
    { value: '2:3', label: '2:3' },
    { value: '3:2', label: '3:2' },
    { value: '3:4', label: '3:4' },
    { value: '4:3', label: '4:3' },
    { value: '9:16', label: '9:16' },
    { value: '16:9', label: '16:9' },
    { value: '1:1', label: '1:1' },
];

// All supported AI image models - will be filtered by available providers
const ALL_AI_MODELS = AVAILABLE_IMAGE_MODELS.map(m => ({
    value: m.id,
    label: m.name,
    provider: m.provider,
    description: m.description,
    tier: m.tier,
    features: m.supportedFeatures,
}));

export default function GenerativeFillPage() {
    const t = useTranslations();
    const locale = useLocale();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const refInputRef = useRef<HTMLInputElement>(null);
    const modelDropdownRef = useRef<HTMLDivElement>(null);
    const { imageUsage: globalImageUsage, decrementImageUsage, refreshUsage, usingPersonalKey } = useUsage();

    // State
    const [editMode, setEditMode] = useState<'single' | 'batch'>('single');
    const [features, setFeatures] = useState<GenerativeFillFeature[]>([]);
    const [selectedFeature, setSelectedFeature] = useState<string>('generative-fill');
    const [originalImage, setOriginalImage] = useState<string | null>(null);
    const [originalImages, setOriginalImages] = useState<string[]>([]);
    const [originalImagesBackup, setOriginalImagesBackup] = useState<string[]>([]); // Backup để phục hồi
    const [editedImages, setEditedImages] = useState<Map<number, string>>(new Map()); // Track edited images separately: index -> edited URL
    const [selectedBatchImages, setSelectedBatchImages] = useState<Set<number>>(new Set()); // Ảnh được chọn trong batch mode
    // Full-screen modal state
    const [fullScreenImageIndex, setFullScreenImageIndex] = useState<number | null>(null);
    const [showOriginalInFullScreen, setShowOriginalInFullScreen] = useState<boolean>(false);
    const [referenceImage, setReferenceImage] = useState<string | null>(null);
    const [prompt, setPrompt] = useState('');
    const [aiModel, setAiModel] = useState('gemini-2.5-flash-image');
    const [aspectRatio, setAspectRatio] = useState('2:3');
    const [numImages, setNumImages] = useState(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processingProgress, setProcessingProgress] = useState(0);
    const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const [resultImages, setResultImages] = useState<Array<{ url: string; createdAt: string; analysis?: string; isSaved?: boolean; originalIndex?: number }>>([]);
    const [showModelDropdown, setShowModelDropdown] = useState(false);
    const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
    const [selectedResultIndices, setSelectedResultIndices] = useState<Set<number>>(new Set());
    const [savingIndex, setSavingIndex] = useState<number | null>(null);
    const [compareMode, setCompareMode] = useState<'off' | 'slider' | 'side-by-side'>('off');
    const [sliderPositions, setSliderPositions] = useState<{ [key: number]: number }>({});

    // Usage state - số lượt tạo ảnh còn lại
    const [imageUsage, setImageUsage] = useState<{ used: number; limit: number; plan: string }>({ used: 0, limit: 5, plan: 'free' });

    // Drag and drop state
    const [isDragging, setIsDragging] = useState(false);
    const dragCounterRef = useRef(0);

    // UI state for keyboard shortcuts
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showRightPanel, setShowRightPanel] = useState(true);
    const [showLeftPanel, setShowLeftPanel] = useState(true);

    // Mobile UI state
    const [mobileLeftPanelOpen, setMobileLeftPanelOpen] = useState(false);
    const [mobileRightPanelOpen, setMobileRightPanelOpen] = useState(false);

    // Available providers state
    const [availableProviders, setAvailableProviders] = useState<{
        gemini: boolean;
        openai: boolean;
        source?: 'system' | 'personal';
    }>({ gemini: true, openai: false, source: 'system' });
    const [loadingProviders, setLoadingProviders] = useState(true);

    // Filtered AI models based on available providers
    const AI_MODELS = ALL_AI_MODELS.filter(model => {
        if (model.provider === 'gemini') return availableProviders.gemini;
        if (model.provider === 'openai') return availableProviders.openai;
        return true;
    });

    // Advanced Options State
    const [advancedOptions, setAdvancedOptions] = useState<{
        lightingEffects: string[];
        vipLighting: string | null;
        options: Record<string, boolean>;
        negativePrompt: string;
    }>({
        lightingEffects: [],
        vipLighting: null,
        options: {},
        negativePrompt: '',
    });

    // Store quick actions for prompt building
    const [quickActionsData, setQuickActionsData] = useState<{
        lightingEffects: any[];
        vipLighting: any[];
        options: any[];
    }>({
        lightingEffects: [],
        vipLighting: [],
        options: [],
    });

    // Outfit Change Options State
    const [outfitShapeOption, setOutfitShapeOption] = useState<'keep-original' | 'adjust-fit'>('keep-original');

    // ID Photo Edit Options State
    const [idPhotoAdditionalParams, setIdPhotoAdditionalParams] = useState<{
        hairstyleOption?: string;
        backgroundColor?: string;
        detailOptions?: string[];
        otherRequests?: string;
    }>({
        hairstyleOption: 'automatic',
        backgroundColor: 'white',
        detailOptions: ['keep-hairstyle', 'keep-face', 'keep-face-details', 'smooth-skin'],
        otherRequests: '',
    });

    // Photo Restore Options State
    const [photoRestoreAdditionalParams, setPhotoRestoreAdditionalParams] = useState<{
        mode?: 'auto-analysis' | 'custom-prompt';
        recoveryOptions?: string[];
        backgroundColor?: string;
        numberOfPeople?: string;
        gender?: string;
        age?: string;
        smile?: string;
        outfitDescription?: string;
        advancedRequirements?: string;
    }>({
        mode: 'auto-analysis',
        recoveryOptions: ['colorize', 'sharpen-background', 'high-quality', 'vietnamese-person'],
        backgroundColor: 'automatic',
        numberOfPeople: '',
        gender: 'unknown',
        age: 'unknown',
        smile: 'unknown',
        outfitDescription: '',
        advancedRequirements: '',
    });

    // Pose Studio Options State
    const [poseStudioAdditionalParams, setPoseStudioAdditionalParams] = useState<{
        poseType?: 'female' | 'male' | 'custom';
        selectedPoses?: string[];
        customPoseText?: string;
    }>({
        poseType: 'female',
        selectedPoses: [],
        customPoseText: '',
    });

    // Trend AI Options State
    const [trendAIAdditionalParams, setTrendAIAdditionalParams] = useState<{
        selectedTrends?: string[];
    }>({
        selectedTrends: [],
    });

    // Generic feature options (tính năng mới có thành phần kiểu Trend AI)
    const [genericFeatureParams, setGenericFeatureParams] = useState<Record<string, { selectedTrends?: string[] }>>({});

    // Close dropdown when clicking outside
    useClickOutside(modelDropdownRef as React.RefObject<HTMLElement>, () => setShowModelDropdown(false));

    // Cleanup progress interval on unmount
    useEffect(() => {
        return () => {
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
            }
        };
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyPress = (e: KeyboardEvent) => {
            // Ignore if user is typing in input/textarea
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
                // Allow Enter key in input to trigger generation
                if (e.key === 'Enter' && target.tagName === 'INPUT') {
                    e.preventDefault();
                    handleProcess();
                }
                return;
            }

            switch (e.key.toLowerCase()) {
                case 'f':
                    // Toggle fullscreen
                    e.preventDefault();
                    setIsFullscreen(prev => !prev);
                    break;
                case 'tab':
                    // Toggle right panel
                    e.preventDefault();
                    setShowRightPanel(prev => !prev);
                    break;
                case 'enter':
                    // Trigger image generation
                    e.preventDefault();
                    handleProcess();
                    break;
                case ' ':
                    // Space - Toggle left panel or other action
                    e.preventDefault();
                    setShowLeftPanel(prev => !prev);
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [originalImage, originalImages, prompt, editMode]);

    // Fetch image usage function - có thể gọi lại sau khi tạo ảnh
    const fetchUsage = useCallback(async () => {
        try {
            const response = await userService.getDashboard();
            if (response?.data) {
                const dashboardData = response.data;
                const usage = dashboardData.usage;
                setImageUsage({
                    used: usage?.imageUsage?.used || usage?.images?.used || 0,
                    limit: usage?.imageUsage?.limit || usage?.images?.limit || 5,
                    plan: dashboardData.plan || 'free',
                });
            }
        } catch (error) {
            console.error('Failed to fetch usage:', error);
        }
    }, []);

    // Fetch image usage on mount
    useEffect(() => {
        fetchUsage();
    }, []);

    // Fetch available providers on mount
    useEffect(() => {
        const fetchProviders = async () => {
            try {
                const response = await userService.getAvailableProviders();
                if (response.data?.providers) {
                    setAvailableProviders(response.data.providers);

                    // Auto-select first available model if current model is not available
                    const providers = response.data.providers;
                    const currentModelProvider = ALL_AI_MODELS.find(m => m.value === aiModel)?.provider;

                    if (currentModelProvider === 'gemini' && !providers.gemini) {
                        // Switch to OpenAI model if available
                        if (providers.openai) {
                            const openaiModel = ALL_AI_MODELS.find(m => m.provider === 'openai');
                            if (openaiModel) setAiModel(openaiModel.value);
                        }
                    } else if (currentModelProvider === 'openai' && !providers.openai) {
                        // Switch to Gemini model if available
                        if (providers.gemini) {
                            const geminiModel = ALL_AI_MODELS.find(m => m.provider === 'gemini');
                            if (geminiModel) setAiModel(geminiModel.value);
                        }
                    }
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

    // Load features
    useEffect(() => {
        const loadFeatures = async () => {
            try {
                const response = await aiService.getGenerativeFillFeatures();
                if (response.data?.features) {
                    setFeatures(response.data.features);
                }
            } catch (error) {
                console.error('Failed to load features:', error);
                // Fallback features
                setFeatures([
                    { type: 'generative-fill', name: 'Generative Fill', nameVi: 'Generative Fill', description: '', descriptionVi: '', icon: 'sparkles', requiresReference: false },
                    { type: 'background-replace', name: 'Background Replace', nameVi: 'Thay nền', description: '', descriptionVi: '', icon: 'image', requiresReference: false },
                    { type: 'outfit-change', name: 'Outfit Change', nameVi: 'Thay trang phục', description: '', descriptionVi: '', icon: 'shirt', requiresReference: true },
                    { type: 'hairstyle-change', name: 'Hairstyle Change', nameVi: 'Thay đổi kiểu tóc', description: '', descriptionVi: '', icon: 'scissors', requiresReference: true },
                    { type: 'id-photo-edit', name: 'ID Photo Edit', nameVi: 'Chỉnh sửa ảnh thẻ', description: '', descriptionVi: '', icon: 'id-card', requiresReference: false },
                    { type: 'baby-studio', name: 'Baby Studio', nameVi: 'Studio cho Bé', description: '', descriptionVi: '', icon: 'baby', requiresReference: false },
                    { type: 'photo-restore', name: 'Photo Restore', nameVi: 'Phục chế ảnh', description: '', descriptionVi: '', icon: 'refresh', requiresReference: false },
                    { type: 'pose-studio', name: 'Pose Studio', nameVi: 'Studio tạo dáng', description: '', descriptionVi: '', icon: 'user', requiresReference: false },
                    { type: 'trend-ai', name: 'Trend AI', nameVi: 'Trend AI', description: '', descriptionVi: '', icon: 'trending', requiresReference: false },
                ]);
            }
        };
        loadFeatures();
    }, []);

    const currentFeature = features.find(f => f.type === selectedFeature);
    const knownFeatureTypes = ['generative-fill', 'background-replace', 'outfit-change', 'hairstyle-change', 'id-photo-edit', 'baby-studio', 'photo-restore', 'pose-studio', 'trend-ai'];
    const isGenericWithOptions = !knownFeatureTypes.includes(selectedFeature) && (currentFeature?.internalComponents?.length ?? 0) > 0;

    // Build prompt suffix from advanced options (for background-replace)
    const buildAdvancedOptionsPrompt = useCallback((options: typeof advancedOptions, locale: string) => {
        const parts: string[] = [];

        // Lighting Effects - use prompts from quick actions
        if (options.lightingEffects.length > 0) {
            const prompts = options.lightingEffects
                .map(id => {
                    const action = quickActionsData.lightingEffects.find(a => a.id === id);
                    return action ? (locale === 'vi' ? action.promptVi : action.promptEn) : null;
                })
                .filter(Boolean);

            if (prompts.length > 0) {
                parts.push(...prompts);
            } else {
                // Fallback to hardcoded labels
                const lightingLabels = {
                    'rim-light': { vi: 'Rim light', en: 'Rim light' },
                    'golden-hour': { vi: 'Giờ vàng', en: 'Golden hour' },
                    'blue-hour': { vi: 'Giờ xanh', en: 'Blue hour' },
                    'studio-light': { vi: 'Ánh sáng studio', en: 'Studio lighting' },
                    'natural-light': { vi: 'Ánh sáng tự nhiên', en: 'Natural light' },
                    'dramatic-light': { vi: 'Ánh sáng kịch tính', en: 'Dramatic lighting' },
                    'soft-light': { vi: 'Ánh sáng mềm', en: 'Soft lighting' },
                    'hard-light': { vi: 'Ánh sáng cứng', en: 'Hard lighting' },
                };
                const effects = options.lightingEffects.map(id =>
                    lightingLabels[id as keyof typeof lightingLabels]
                        ? (locale === 'vi' ? lightingLabels[id as keyof typeof lightingLabels].vi : lightingLabels[id as keyof typeof lightingLabels].en)
                        : id
                );
                parts.push((locale === 'vi' ? 'Hiệu ứng ánh sáng: ' : 'Lighting effects: ') + effects.join(', '));
            }
        }

        // VIP Lighting - use prompt from quick action
        if (options.vipLighting) {
            const action = quickActionsData.vipLighting.find(a => a.id === options.vipLighting);
            if (action) {
                parts.push(locale === 'vi' ? action.promptVi : action.promptEn);
            } else {
                // Fallback to hardcoded
                const vipLabels = {
                    'cinematic': { vi: 'Cinematic', en: 'Cinematic' },
                    'portrait-pro': { vi: 'Portrait Pro', en: 'Portrait Pro' },
                    'fashion': { vi: 'Fashion', en: 'Fashion' },
                    'wedding': { vi: 'Wedding', en: 'Wedding' },
                    'luxury': { vi: 'Luxury', en: 'Luxury' },
                };
                const vipLabel = vipLabels[options.vipLighting as keyof typeof vipLabels];
                if (vipLabel) {
                    parts.push((locale === 'vi' ? 'Ánh sáng VIP: ' : 'VIP lighting: ') + (locale === 'vi' ? vipLabel.vi : vipLabel.en));
                }
            }
        }

        // General Options - use prompts from quick actions
        const selectedOptionIds = Object.entries(options.options)
            .filter(([_, enabled]) => enabled)
            .map(([id]) => id);

        if (selectedOptionIds.length > 0) {
            const prompts = selectedOptionIds
                .map(id => {
                    const action = quickActionsData.options.find(a => a.id === id);
                    return action ? (locale === 'vi' ? action.promptVi : action.promptEn) : null;
                })
                .filter(Boolean);

            if (prompts.length > 0) {
                parts.push(...prompts);
            } else {
                // Fallback to hardcoded
                const generalLabels = {
                    'enhance-quality': { vi: 'Nâng cao chất lượng', en: 'Enhance quality' },
                    'remove-noises': { vi: 'Xóa nhiễu', en: 'Remove noises' },
                    'color-correction': { vi: 'Hiệu chỉnh màu', en: 'Color correction' },
                    'skin-smoothing': { vi: 'Làm mịn da', en: 'Skin smoothing' },
                };
                const selectedGeneralOptions = selectedOptionIds.map(id => {
                    const label = generalLabels[id as keyof typeof generalLabels];
                    return label ? (locale === 'vi' ? label.vi : label.en) : id;
                });
                parts.push((locale === 'vi' ? 'Tùy chọn: ' : 'Options: ') + selectedGeneralOptions.join(', '));
            }
        }

        return parts.length > 0 ? parts.join('. ') : '';
    }, [quickActionsData, locale]);

    // Update prompt when advanced options change (for background-replace only)
    const prevAdvancedOptionsRef = useRef(advancedOptions);
    useEffect(() => {
        if (selectedFeature === 'background-replace') {
            // Check if advanced options actually changed
            const optionsChanged = JSON.stringify(prevAdvancedOptionsRef.current) !== JSON.stringify(advancedOptions);

            if (optionsChanged) {
                prevAdvancedOptionsRef.current = advancedOptions;

                // Extract base prompt (remove previous options suffix if exists)
                // Pattern to match options suffix: . Option Name: value
                const optionsPattern = /\s*\.\s*(Hiệu ứng ánh sáng|Lighting effects|Ánh sáng VIP|VIP lighting|Tùy chọn|Options):.*$/i;
                const currentBase = prompt.replace(optionsPattern, '').trim();
                const optionsPrompt = buildAdvancedOptionsPrompt(advancedOptions, locale);

                // Build new prompt: base + options
                let newPrompt = currentBase;
                if (optionsPrompt) {
                    if (newPrompt) {
                        newPrompt = `${newPrompt}. ${optionsPrompt}`;
                    } else {
                        newPrompt = optionsPrompt;
                    }
                }

                // Update prompt if different
                if (newPrompt !== prompt) {
                    setPrompt(newPrompt);
                }
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [advancedOptions, selectedFeature, locale]);

    // Handle feature change - reset advanced options if switching away from background-replace
    const handleFeatureChange = (featureType: string) => {
        setSelectedFeature(featureType);
        // Reset advanced options if switching away from background-replace
        if (featureType !== 'background-replace') {
            setAdvancedOptions({
                lightingEffects: [],
                vipLighting: null,
                options: {},
                negativePrompt: '',
            });
        }
        // Reset outfit shape option if switching away from outfit features
        if (featureType !== 'outfit-change') {
            setOutfitShapeOption('keep-original');
        }
        // Reset id-photo-edit options if switching away from id-photo-edit
        if (featureType !== 'id-photo-edit') {
            setIdPhotoAdditionalParams({
                hairstyleOption: 'automatic',
                backgroundColor: 'white',
                detailOptions: ['keep-hairstyle', 'keep-face', 'keep-face-details', 'smooth-skin'],
                otherRequests: '',
            });
        }
        // Reset photo-restore options if switching away from photo-restore
        if (featureType !== 'photo-restore') {
            setPhotoRestoreAdditionalParams({
                mode: 'auto-analysis',
                recoveryOptions: ['colorize', 'sharpen-background', 'high-quality', 'vietnamese-person'],
                backgroundColor: 'automatic',
                numberOfPeople: '',
                gender: 'unknown',
                age: 'unknown',
                smile: 'unknown',
                outfitDescription: '',
                advancedRequirements: '',
            });
        }
        // Reset pose-studio options if switching away from pose-studio
        if (featureType !== 'pose-studio') {
            setPoseStudioAdditionalParams({
                poseType: 'female',
                selectedPoses: [],
                customPoseText: '',
            });
        }
        // Reset trend-ai options if switching away from trend-ai
        if (featureType !== 'trend-ai') {
            setTrendAIAdditionalParams({ selectedTrends: [] });
        }
        // Generic feature params: không reset khi đổi feature (giữ theo từng tính năng)
    };

    // Handle image upload
    const handleImageUpload = useCallback((
        event: React.ChangeEvent<HTMLInputElement>,
        type: 'original' | 'reference'
    ) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error(t('generativeFill.invalidImage'));
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target?.result as string;
            if (type === 'original') {
                setOriginalImage(base64);
            } else {
                setReferenceImage(base64);
            }
        };
        reader.readAsDataURL(file);
    }, [t]);

    // Drag and Drop handlers
    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounterRef.current++;
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
            setIsDragging(true);
        }
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounterRef.current--;
        if (dragCounterRef.current === 0) {
            setIsDragging(false);
        }
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        dragCounterRef.current = 0;

        const files = e.dataTransfer.files;
        if (!files || files.length === 0) return;

        if (editMode === 'single') {
            // Single mode: only take first image
            const file = files[0];
            if (!file.type.startsWith('image/')) {
                toast.error(t('generativeFill.invalidImage'));
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                const base64 = e.target?.result as string;
                setOriginalImage(base64);
            };
            reader.readAsDataURL(file);
        } else {
            // Batch mode: accept multiple images
            const validFiles = Array.from(files).filter(file =>
                file.type.startsWith('image/')
            );

            if (validFiles.length === 0) {
                toast.error(t('generativeFill.invalidImage'));
                return;
            }

            const newImages: (string | null)[] = new Array(validFiles.length).fill(null);
            let loadedCount = 0;

            validFiles.forEach((file, index) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const base64 = e.target?.result as string;
                    newImages[index] = base64;
                    loadedCount++;

                    if (loadedCount === validFiles.length) {
                        const loadedImages = newImages.filter(img => img !== null) as string[];
                        setOriginalImages(prev => {
                            const updated = [...prev, ...loadedImages];
                            setOriginalImagesBackup([...prev, ...loadedImages]);
                            return updated;
                        });
                        toast.success(locale === 'vi'
                            ? `Đã thêm ${loadedImages.length} ảnh`
                            : `Added ${loadedImages.length} images`);
                    }
                };
                reader.readAsDataURL(file);
            });
        }
    }, [editMode, t, locale]);

    // Process image
    const handleProcess = async () => {
        // Check if any AI model is available
        if (AI_MODELS.length === 0) {
            toast.error(locale === 'vi'
                ? 'Chưa có API key nào khả dụng. Vui lòng thêm API key trong phần Cài đặt.'
                : 'No API key available. Please add an API key in Settings.');
            return;
        }

        // Check for image based on mode
        if (editMode === 'single' && !originalImage) {
            toast.error(t('generativeFill.selectImage'));
            return;
        }

        if (editMode === 'batch') {
            if (originalImages.length === 0) {
                toast.error(t('generativeFill.selectImage'));
                return;
            }
            // Check if any images are selected in batch mode
            if (selectedBatchImages.size === 0) {
                toast.error(locale === 'vi'
                    ? 'Vui lòng chọn ít nhất một ảnh để xử lý'
                    : 'Please select at least one image to process');
                return;
            }
        }

        if (!prompt.trim()) {
            toast.error(t('generativeFill.enterPrompt'));
            return;
        }

        // Only require reference image for features that explicitly require it
        // Background-replace, outfit-change, hairstyle-change, id-photo-edit, pose-studio, and trend-ai don't require reference image, but can use it if provided
        if (currentFeature?.requiresReference &&
            selectedFeature !== 'background-replace' &&
            selectedFeature !== 'outfit-change' &&
            selectedFeature !== 'hairstyle-change' &&
            selectedFeature !== 'id-photo-edit' &&
            selectedFeature !== 'pose-studio' &&
            selectedFeature !== 'trend-ai' &&
            !referenceImage) {
            toast.error(t('generativeFill.selectReference'));
            return;
        }

        setIsProcessing(true);
        setProcessingProgress(0);

        // Simulate progress animation
        progressIntervalRef.current = setInterval(() => {
            setProcessingProgress(prev => {
                // Slow down as we approach 90%
                if (prev >= 90) return prev;
                if (prev >= 70) return prev + 0.5;
                if (prev >= 50) return prev + 1;
                return prev + 2;
            });
        }, 200);

        try {
            // Only include advanced options for background-replace feature
            const config: any = {
                aiModel,
                aspectRatio,
                numImages,
            };

            if (selectedFeature === 'background-replace') {
                config.additionalParams = {
                    lightingEffects: advancedOptions.lightingEffects,
                    vipLighting: advancedOptions.vipLighting,
                    options: advancedOptions.options,
                    negativePrompt: advancedOptions.negativePrompt,
                };
            }

            // Include outfit-specific options for outfit-change feature
            if (selectedFeature === 'outfit-change') {
                if (!config.additionalParams) {
                    config.additionalParams = {};
                }
                config.additionalParams.shapeOption = outfitShapeOption;
            }

            // Include id-photo-edit specific options
            if (selectedFeature === 'id-photo-edit') {
                if (!config.additionalParams) {
                    config.additionalParams = {};
                }
                config.additionalParams.hairstyleOption = idPhotoAdditionalParams.hairstyleOption;
                config.additionalParams.backgroundColor = idPhotoAdditionalParams.backgroundColor;
                config.additionalParams.detailOptions = idPhotoAdditionalParams.detailOptions;
            }

            // Include photo-restore specific options
            if (selectedFeature === 'photo-restore') {
                if (!config.additionalParams) {
                    config.additionalParams = {};
                }
                config.additionalParams.mode = photoRestoreAdditionalParams.mode;
                config.additionalParams.recoveryOptions = photoRestoreAdditionalParams.recoveryOptions;
                config.additionalParams.backgroundColor = photoRestoreAdditionalParams.backgroundColor;
                config.additionalParams.numberOfPeople = photoRestoreAdditionalParams.numberOfPeople;
                config.additionalParams.gender = photoRestoreAdditionalParams.gender;
                config.additionalParams.age = photoRestoreAdditionalParams.age;
                config.additionalParams.smile = photoRestoreAdditionalParams.smile;
                config.additionalParams.outfitDescription = photoRestoreAdditionalParams.outfitDescription;
            }

            // Include pose-studio specific options
            if (selectedFeature === 'pose-studio') {
                if (!config.additionalParams) {
                    config.additionalParams = {};
                }
                config.additionalParams.poseType = poseStudioAdditionalParams.poseType;
                config.additionalParams.selectedPoses = poseStudioAdditionalParams.selectedPoses;
                config.additionalParams.customPoseText = poseStudioAdditionalParams.customPoseText;
            }

            // Include trend-ai specific options
            if (selectedFeature === 'trend-ai') {
                if (!config.additionalParams) config.additionalParams = {};
                config.additionalParams.selectedTrends = trendAIAdditionalParams.selectedTrends;
            }
            if (isGenericWithOptions) {
                const gp = genericFeatureParams[selectedFeature];
                if (gp?.selectedTrends != null) {
                    if (!config.additionalParams) config.additionalParams = {};
                    config.additionalParams.selectedTrends = gp.selectedTrends;
                }
            }

            // Handle batch mode: process only selected images separately and combine results
            if (editMode === 'batch') {
                const allResults: Array<{ url: string; createdAt: string; analysis?: string; originalIndex?: number }> = [];
                const selectedIndices = Array.from(selectedBatchImages).sort((a, b) => a - b);

                // Process only selected images in batch mode
                for (const originalIndex of selectedIndices) {
                    try {
                        const response = await aiService.processGenerativeFill({
                            featureType: selectedFeature,
                            originalImage: originalImages[originalIndex],
                            referenceImage: referenceImage || undefined,
                            prompt,
                            config,
                        });

                        if (response.success && response.data?.resultImages) {
                            // Add all result images from this batch item with originalIndex mapping
                            const resultsWithMapping = response.data.resultImages.map(img => ({
                                ...img,
                                originalIndex: originalIndex
                            }));
                            allResults.push(...resultsWithMapping);
                        }
                    } catch (error) {
                        console.error(`Error processing image ${originalIndex + 1}:`, error);
                        // Continue with other images even if one fails
                    }
                }

                if (allResults.length > 0) {
                    setResultImages(allResults);
                    toast.success(t('generativeFill.processSuccess'));
                    // Refresh usage sau khi tạo ảnh thành công
                    decrementImageUsage(allResults.length);
                    refreshUsage();
                } else {
                    toast.error('No images returned');
                }
            } else {
                // Single mode or batch with one image
                const response = await aiService.processGenerativeFill({
                    featureType: selectedFeature,
                    originalImage: editMode === 'single' ? originalImage! : originalImages[0],
                    referenceImage: referenceImage || undefined,
                    prompt,
                    config,
                });

                if (response.success && response.data?.resultImages) {
                    setResultImages(response.data.resultImages);
                    toast.success(t('generativeFill.processSuccess'));
                    // Refresh usage sau khi tạo ảnh thành công
                    decrementImageUsage(response.data.resultImages.length);
                    refreshUsage();
                } else {
                    console.error('No result images in response:', response);
                    toast.error('No images returned');
                }
            }
        } catch (error: unknown) {
            // Kiểm tra lỗi hết quota
            const axiosError = error as { response?: { data?: { error?: { code?: string; message?: string; data?: { used: number; limit: number; plan: string } } } } };
            if (axiosError?.response?.data?.error?.code === 'IMAGE_QUOTA_EXCEEDED') {
                const quotaData = axiosError.response.data.error.data;
                const errorMsg = axiosError.response.data.error.message || 'Bạn đã hết lượt tạo ảnh trong tháng này.';

                // Hiển thị toast với nút hành động
                toast((t) => (
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <span className="text-red-500">⚠️</span>
                            <span className="font-medium">{errorMsg}</span>
                        </div>
                        {quotaData && (
                            <div className="text-sm text-gray-600">
                                Đã dùng: {quotaData.used}/{quotaData.limit} lượt
                            </div>
                        )}
                        <div className="flex gap-2 mt-2">
                            <button
                                onClick={() => {
                                    toast.dismiss(t.id);
                                    window.location.href = '/dashboard/billing';
                                }}
                                className="px-3 py-1 bg-purple-600 text-white text-sm rounded-md hover:bg-purple-700"
                            >
                                Nâng cấp gói
                            </button>
                            <button
                                onClick={() => {
                                    toast.dismiss(t.id);
                                    window.location.href = '/dashboard/settings';
                                }}
                                className="px-3 py-1 bg-gray-200 text-gray-800 text-sm rounded-md hover:bg-gray-300"
                            >
                                Dùng API Key cá nhân
                            </button>
                        </div>
                    </div>
                ), { duration: 10000 });
                return;
            }

            const errorMessage = error instanceof Error ? error.message : t('generativeFill.processError');
            toast.error(errorMessage);
        } finally {
            // Complete progress animation
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
                progressIntervalRef.current = null;
            }
            setProcessingProgress(100);
            setTimeout(() => {
                setIsProcessing(false);
                setProcessingProgress(0);
            }, 300);
        }
    };

    // Download image using proxy to avoid CORS issues
    const handleDownload = async (imageUrl: string, index: number) => {
        try {
            // Use proxy download API to avoid CORS issues in production
            const response = await aiService.proxyDownloadImage(imageUrl);
            const blob = response instanceof Blob ? response : new Blob([response], { type: 'image/png' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `generative-fill-${Date.now()}-${index + 1}.png`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success(t('generativeFill.downloadSuccess'));
        } catch {
            // Fallback to direct download if proxy fails
            try {
                const response = await fetch(imageUrl);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `generative-fill-${Date.now()}-${index + 1}.png`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast.success(t('generativeFill.downloadSuccess'));
            } catch {
                toast.error(t('generativeFill.downloadError'));
            }
        }
    };

    // Download all result images
    const handleDownloadAll = async () => {
        if (resultImages.length === 0) {
            toast.error(t('generativeFill.noImagesToDownload'));
            return;
        }

        let successCount = 0;
        let failCount = 0;
        const timestamp = Date.now();

        const loadingToast = toast.loading(t('generativeFill.downloadingImages', { count: resultImages.length }));

        // Download all images sequentially to avoid overwhelming the browser
        for (let i = 0; i < resultImages.length; i++) {
            const image = resultImages[i];
            let downloaded = false;

            try {
                // Use proxy download API to avoid CORS issues
                const blob = await aiService.proxyDownloadImage(image.url);

                // Ensure we have a valid blob
                if (!blob || !(blob instanceof Blob)) {
                    throw new Error('Invalid blob response');
                }

                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `generative-fill-${timestamp}-${i + 1}.png`;
                document.body.appendChild(a);
                a.click();

                // Clean up after a short delay
                setTimeout(() => {
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                }, 100);

                downloaded = true;
                successCount++;

                // Small delay between downloads to avoid browser blocking
                if (i < resultImages.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 300));
                }
            } catch (error) {
                console.error(`Proxy download failed for image ${i + 1}, trying direct download:`, error);

                // Fallback to direct download if proxy fails
                try {
                    const response = await fetch(image.url);
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }

                    const blob = await response.blob();
                    if (!blob || blob.size === 0) {
                        throw new Error('Empty blob received');
                    }

                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `generative-fill-${timestamp}-${i + 1}.png`;
                    document.body.appendChild(a);
                    a.click();

                    // Clean up after a short delay
                    setTimeout(() => {
                        window.URL.revokeObjectURL(url);
                        document.body.removeChild(a);
                    }, 100);

                    downloaded = true;
                    successCount++;

                    if (i < resultImages.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 300));
                    }
                } catch (fallbackError) {
                    console.error(`Error downloading image ${i + 1}:`, fallbackError);
                    failCount++;
                }
            }
        }

        // Dismiss loading toast
        toast.dismiss(loadingToast);

        // Show result message
        if (successCount > 0 && failCount === 0) {
            toast.success(t('generativeFill.downloadSuccessCount', { count: successCount }));
        } else if (successCount > 0 && failCount > 0) {
            toast(t('generativeFill.downloadPartial', { success: successCount, total: resultImages.length, fail: failCount }), {
                icon: '⚠️',
            });
        } else {
            toast.error(t('generativeFill.downloadFailed'));
        }
    };

    // Save image to history
    const handleSaveToHistory = async (imageUrl: string, index: number) => {
        setSavingIndex(index);
        try {
            await aiService.saveGenerativeFillImage({
                featureType: selectedFeature,
                prompt: prompt,
                resultUrl: imageUrl,
                originalImage: editMode === 'single' ? originalImage || '' : originalImages[0] || '',
                referenceImage: referenceImage || undefined,
                config: {
                    aiModel,
                    aspectRatio,
                    numImages,
                },
            });

            // Update state to mark as saved
            setResultImages((prev) =>
                prev.map((img, i) =>
                    i === index ? { ...img, isSaved: true } : img
                )
            );

            toast.success(t('image.saveSuccess'));
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : t('image.saveError');
            toast.error(errorMessage);
        } finally {
            setSavingIndex(null);
        }
    };

    // Toggle selection of result image
    const handleToggleResultSelection = (index: number) => {
        setSelectedResultIndices(prev => {
            const newSet = new Set(prev);
            if (newSet.has(index)) {
                newSet.delete(index);
            } else {
                newSet.add(index);
            }
            return newSet;
        });
    };

    // Use selected images - Replace original images with selected result images
    const handleUseSelectedImages = () => {
        // For single mode, use the clicked image
        if (editMode === 'single') {
            if (selectedImageIndex !== null) {
                setOriginalImage(resultImages[selectedImageIndex].url);
                setResultImages([]);
                setSelectedImageIndex(null);
                setSelectedResultIndices(new Set());
                toast.success(t('generativeFill.useImage'));
            }
            return;
        }

        // For batch mode, use selected images - update only selected original images
        if (selectedResultIndices.size === 0) {
            toast.error(t('generativeFill.selectImagesToUse') || 'Please select at least one image');
            return;
        }

        // Create a map of originalIndex -> result image URL (use first selected result for each original)
        const originalIndexToResultUrl = new Map<number, string>();
        const selectedIndicesArray = Array.from(selectedResultIndices).sort((a, b) => a - b);

        // Group selected results by originalIndex and use the first one for each original
        for (const resultIndex of selectedIndicesArray) {
            const resultImage = resultImages[resultIndex];
            if (resultImage.originalIndex !== undefined) {
                if (!originalIndexToResultUrl.has(resultImage.originalIndex)) {
                    originalIndexToResultUrl.set(resultImage.originalIndex, resultImage.url);
                }
            }
        }

        // Check if we have any valid mappings
        if (originalIndexToResultUrl.size === 0) {
            toast.error(locale === 'vi'
                ? 'Không thể xác định ảnh gốc tương ứng. Vui lòng thử lại.'
                : 'Cannot determine corresponding original images. Please try again.');
            return;
        }

        // Store edited images separately, keep originals unchanged
        setEditedImages(prev => {
            const updated = new Map(prev);
            originalIndexToResultUrl.forEach((url, originalIndex) => {
                if (originalIndex >= 0 && originalIndex < originalImages.length) {
                    updated.set(originalIndex, url);
                }
            });
            return updated;
        });
        // Update display to show edited versions
        setOriginalImages(prev => {
            const updated = [...prev];
            originalIndexToResultUrl.forEach((url, originalIndex) => {
                if (originalIndex >= 0 && originalIndex < updated.length) {
                    updated[originalIndex] = url;
                }
            });
            return updated;
        });

        setResultImages([]);
        setSelectedImageIndex(null);
        setSelectedResultIndices(new Set());
        toast.success(t('generativeFill.useImage'));
    };

    // Use all result images
    const handleUseAllImages = () => {
        if (resultImages.length === 0) {
            toast.error(t('generativeFill.noImagesToUse'));
            return;
        }

        // For single mode, use the first result image
        if (editMode === 'single') {
            setOriginalImage(resultImages[0].url);
            setResultImages([]);
            setSelectedImageIndex(null);
            setSelectedResultIndices(new Set());
            toast.success(t('generativeFill.imageUsed'));
            return;
        }

        // For batch mode, use all result images - map by originalIndex
        const originalIndexToResultUrl = new Map<number, string>();

        // Group all results by originalIndex and use the first one for each original
        for (const resultImage of resultImages) {
            if (resultImage.originalIndex !== undefined) {
                if (!originalIndexToResultUrl.has(resultImage.originalIndex)) {
                    originalIndexToResultUrl.set(resultImage.originalIndex, resultImage.url);
                }
            }
        }

        // Check if we have any valid mappings
        if (originalIndexToResultUrl.size === 0) {
            toast.error(locale === 'vi'
                ? 'Không thể xác định ảnh gốc tương ứng. Vui lòng thử lại.'
                : 'Cannot determine corresponding original images. Please try again.');
            return;
        }

        // Store edited images separately, keep originals unchanged
        setEditedImages(prev => {
            const updated = new Map(prev);
            originalIndexToResultUrl.forEach((url, originalIndex) => {
                if (originalIndex >= 0 && originalIndex < originalImages.length) {
                    updated.set(originalIndex, url);
                }
            });
            return updated;
        });
        // Update display to show edited versions
        setOriginalImages(prev => {
            const updated = [...prev];
            originalIndexToResultUrl.forEach((url, originalIndex) => {
                if (originalIndex >= 0 && originalIndex < updated.length) {
                    updated[originalIndex] = url;
                }
            });
            return updated;
        });

        setResultImages([]);
        setSelectedImageIndex(null);
        setSelectedResultIndices(new Set());
        toast.success(t('generativeFill.imagesUsed', { count: originalIndexToResultUrl.size }));
    };

    // Handle batch image upload
    const handleBatchImageUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files) return;

        const validFiles = Array.from(files).filter(file =>
            file.type.startsWith('image/')
        );

        if (validFiles.length === 0) return;

        const newImages: (string | null)[] = new Array(validFiles.length).fill(null);
        let loadedCount = 0;

        validFiles.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const base64 = e.target?.result as string;
                newImages[index] = base64;
                loadedCount++;

                if (loadedCount === validFiles.length) {
                    const loadedImages = newImages.filter(img => img !== null) as string[];
                    setOriginalImages(prev => {
                        const updated = [...prev, ...loadedImages];
                        // Backup images for restore functionality
                        setOriginalImagesBackup([...prev, ...loadedImages]);
                        return updated;
                    });
                }
            };
            reader.readAsDataURL(file);
        });

        // Reset input to allow re-selecting same files
        event.target.value = '';
    }, []);

    // Handle select all images in batch mode
    const handleSelectAllBatch = () => {
        setSelectedBatchImages(new Set(originalImages.map((_, index) => index)));
    };

    // Handle deselect all images in batch mode
    const handleDeselectAllBatch = () => {
        setSelectedBatchImages(new Set());
    };

    // Handle delete all selected images in batch mode
    const handleDeleteSelectedBatch = () => {
        if (selectedBatchImages.size === 0) {
            toast.error(t('generativeFill.selectAtLeastOne'));
            return;
        }
        const indicesToDelete = Array.from(selectedBatchImages).sort((a, b) => b - a);
        setOriginalImages(prev => {
            const updated = prev.filter((_, index) => !selectedBatchImages.has(index));
            setOriginalImagesBackup(updated);
            return updated;
        });
        // Update editedImages Map - remove deleted indices and adjust remaining indices
        setEditedImages(prev => {
            const updated = new Map<number, string>();
            const deletedSet = new Set(indicesToDelete);
            let newIndex = 0;
            prev.forEach((url, idx) => {
                if (!deletedSet.has(idx)) {
                    // Count how many deleted indices are before this one
                    const deletedBefore = indicesToDelete.filter(delIdx => delIdx < idx).length;
                    updated.set(idx - deletedBefore, url);
                }
            });
            return updated;
        });
        setSelectedBatchImages(new Set());
        toast.success(t('generativeFill.deletedImages', { count: indicesToDelete.length }));
    };

    // Handle delete all images in batch mode
    const handleDeleteAllBatch = () => {
        if (originalImages.length === 0) return;
        setOriginalImages([]);
        setOriginalImagesBackup([]);
        setEditedImages(new Map());
        setSelectedBatchImages(new Set());
        toast.success(t('generativeFill.deletedAllImages'));
    };

    // Handle download all selected images in batch mode
    const handleDownloadAllBatch = async () => {
        const imagesToDownload = selectedBatchImages.size > 0
            ? Array.from(selectedBatchImages).map(i => originalImages[i])
            : originalImages;

        if (imagesToDownload.length === 0) {
            toast.error(t('generativeFill.noImagesToDownload'));
            return;
        }

        for (let i = 0; i < imagesToDownload.length; i++) {
            try {
                // Use proxy download to avoid CORS issues
                const blob = await aiService.proxyDownloadImage(imagesToDownload[i]);
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `batch-image-${Date.now()}-${i + 1}.png`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                // Small delay to prevent browser blocking multiple downloads
                await new Promise(resolve => setTimeout(resolve, 100));
            } catch (error) {
                // Fallback to direct download
                try {
                    const response = await fetch(imagesToDownload[i]);
                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `batch-image-${Date.now()}-${i + 1}.png`;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                    await new Promise(resolve => setTimeout(resolve, 100));
                } catch (fallbackError) {
                    console.error(`Error downloading image ${i + 1}:`, fallbackError);
                }
            }
        }
        toast.success(t('generativeFill.downloadedImages', { count: imagesToDownload.length }));
    };

    // Handle toggle select single image in batch mode
    const handleToggleBatchImageSelection = (index: number) => {
        setSelectedBatchImages(prev => {
            const newSet = new Set(prev);
            if (newSet.has(index)) {
                newSet.delete(index);
            } else {
                newSet.add(index);
            }
            return newSet;
        });
    };

    // Handle regenerate image with current prompt in batch mode
    const handleRegenerateBatchImage = async (index: number) => {
        if (!originalImages[index]) {
            toast.error(locale === 'vi' ? 'Không có ảnh để tạo lại' : 'No image to regenerate');
            return;
        }

        if (!prompt.trim()) {
            toast.error(t('generativeFill.enterPrompt'));
            return;
        }

        // Check if any AI model is available
        if (AI_MODELS.length === 0) {
            toast.error(locale === 'vi'
                ? 'Chưa có API key nào khả dụng. Vui lòng thêm API key trong phần Cài đặt.'
                : 'No API key available. Please add an API key in Settings.');
            return;
        }

        setIsProcessing(true);
        setProcessingProgress(0);

        // Simulate progress animation
        const progressInterval = setInterval(() => {
            setProcessingProgress(prev => {
                if (prev >= 90) return prev;
                if (prev >= 70) return prev + 0.5;
                if (prev >= 50) return prev + 1;
                return prev + 2;
            });
        }, 200);

        try {
            // Build config similar to handleProcess
            const config: any = {
                aiModel,
                aspectRatio,
                numImages: 1, // Only generate 1 image for regeneration
            };

            // Include feature-specific options
            if (selectedFeature === 'background-replace') {
                config.additionalParams = {
                    lightingEffects: advancedOptions.lightingEffects,
                    vipLighting: advancedOptions.vipLighting,
                    options: advancedOptions.options,
                    negativePrompt: advancedOptions.negativePrompt,
                };
            }

            if (selectedFeature === 'outfit-change') {
                if (!config.additionalParams) {
                    config.additionalParams = {};
                }
                config.additionalParams.shapeOption = outfitShapeOption;
            }

            if (selectedFeature === 'id-photo-edit') {
                if (!config.additionalParams) {
                    config.additionalParams = {};
                }
                config.additionalParams.hairstyleOption = idPhotoAdditionalParams.hairstyleOption;
                config.additionalParams.backgroundColor = idPhotoAdditionalParams.backgroundColor;
                config.additionalParams.detailOptions = idPhotoAdditionalParams.detailOptions;
            }

            if (selectedFeature === 'photo-restore') {
                if (!config.additionalParams) {
                    config.additionalParams = {};
                }
                config.additionalParams.mode = photoRestoreAdditionalParams.mode;
                config.additionalParams.recoveryOptions = photoRestoreAdditionalParams.recoveryOptions;
                config.additionalParams.backgroundColor = photoRestoreAdditionalParams.backgroundColor;
                config.additionalParams.numberOfPeople = photoRestoreAdditionalParams.numberOfPeople;
                config.additionalParams.gender = photoRestoreAdditionalParams.gender;
                config.additionalParams.age = photoRestoreAdditionalParams.age;
                config.additionalParams.smile = photoRestoreAdditionalParams.smile;
                config.additionalParams.outfitDescription = photoRestoreAdditionalParams.outfitDescription;
            }

            if (selectedFeature === 'pose-studio') {
                if (!config.additionalParams) {
                    config.additionalParams = {};
                }
                config.additionalParams.poseType = poseStudioAdditionalParams.poseType;
                config.additionalParams.selectedPoses = poseStudioAdditionalParams.selectedPoses;
                config.additionalParams.customPoseText = poseStudioAdditionalParams.customPoseText;
            }

            if (selectedFeature === 'trend-ai') {
                if (!config.additionalParams) config.additionalParams = {};
                config.additionalParams.selectedTrends = trendAIAdditionalParams.selectedTrends;
            }
            if (isGenericWithOptions) {
                const gp = genericFeatureParams[selectedFeature];
                if (gp?.selectedTrends != null) {
                    if (!config.additionalParams) config.additionalParams = {};
                    config.additionalParams.selectedTrends = gp.selectedTrends;
                }
            }

            // Process the image at this index
            const response = await aiService.processGenerativeFill({
                featureType: selectedFeature,
                originalImage: originalImages[index],
                referenceImage: referenceImage || undefined,
                prompt,
                config,
            });

            clearInterval(progressInterval);
            setProcessingProgress(100);

            if (response.success && response.data?.resultImages && response.data.resultImages.length > 0) {
                // Store edited image separately, keep original unchanged
                const newImage = response.data.resultImages[0].url;
                setEditedImages(prev => {
                    const updated = new Map(prev);
                    updated.set(index, newImage);
                    return updated;
                });
                // Update display to show edited version
                setOriginalImages(prev => {
                    const updated = [...prev];
                    updated[index] = newImage;
                    return updated;
                });
                toast.success(locale === 'vi' ? 'Đã tạo lại ảnh thành công' : 'Image regenerated successfully');
                // Refresh usage
                decrementImageUsage(1);
                refreshUsage();
            } else {
                toast.error(locale === 'vi' ? 'Không thể tạo lại ảnh' : 'Failed to regenerate image');
            }
        } catch (error: unknown) {
            clearInterval(progressInterval);
            const axiosError = error as { response?: { data?: { error?: { code?: string; message?: string } } } };
            if (axiosError?.response?.data?.error?.code === 'IMAGE_QUOTA_EXCEEDED') {
                const errorMsg = axiosError.response.data.error.message || 'Bạn đã hết lượt tạo ảnh trong tháng này.';
                toast.error(errorMsg);
            } else {
                const errorMessage = axiosError?.response?.data?.error?.message || (error instanceof Error ? error.message : 'Unknown error');
                toast.error(errorMessage);
            }
        } finally {
            setIsProcessing(false);
            setProcessingProgress(0);
        }
    };

    // Handle download single image in batch mode
    const handleDownloadBatchImage = async (index: number) => {
        try {
            // Use proxy download to avoid CORS issues
            const blob = await aiService.proxyDownloadImage(originalImages[index]);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `batch-image-${Date.now()}-${index + 1}.png`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success(t('generativeFill.downloadSuccess'));
        } catch {
            // Fallback to direct download
            try {
                const response = await fetch(originalImages[index]);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `batch-image-${Date.now()}-${index + 1}.png`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast.success(t('generativeFill.downloadSuccess'));
            } catch {
                toast.error(t('generativeFill.downloadError'));
            }
        }
    };

    // Handle delete single image in batch mode
    const handleDeleteBatchImage = (index: number) => {
        setOriginalImages(prev => {
            const updated = prev.filter((_, i) => i !== index);
            setOriginalImagesBackup(prevBackup => prevBackup.filter((_, i) => i !== index));
            return updated;
        });
        // Update editedImages Map - remove deleted index and adjust remaining indices
        setEditedImages(prev => {
            const updated = new Map<number, string>();
            prev.forEach((url, idx) => {
                if (idx < index) {
                    updated.set(idx, url);
                } else if (idx > index) {
                    updated.set(idx - 1, url);
                }
                // Skip idx === index (deleted)
            });
            return updated;
        });
        setSelectedBatchImages(prev => {
            const newSet = new Set(prev);
            newSet.delete(index);
            // Adjust indices after deletion
            const adjusted = new Set<number>();
            newSet.forEach(idx => {
                if (idx < index) {
                    adjusted.add(idx);
                } else if (idx > index) {
                    adjusted.add(idx - 1);
                }
            });
            return adjusted;
        });
    };

    // Get current feature name for mobile header
    const currentFeatureName = features.find(f => f.type === selectedFeature);

    return (
        <div className={`flex flex-col lg:flex-row bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden ${isFullscreen ? 'fixed inset-0 z-50' : 'h-[calc(100vh-4rem)]'}`}>

            {/* Mobile Header Bar */}
            <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-white/90 backdrop-blur-sm border-b border-gray-200/50 shadow-sm">
                {/* Left: Feature selector button */}
                <button
                    onClick={() => setMobileLeftPanelOpen(true)}
                    className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                >
                    <Menu className="w-5 h-5 text-gray-600" />
                    <span className="text-sm font-medium text-gray-700 max-w-[120px] truncate">
                        {currentFeatureName ? (locale === 'vi' ? currentFeatureName.nameVi : currentFeatureName.name) : t('generativeFill.title')}
                    </span>
                </button>

                {/* Center: Usage badge (compact) */}
                {!usingPersonalKey && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-violet-500 to-purple-500 rounded-full text-white text-xs font-semibold shadow-sm">
                        <Zap className="w-3.5 h-3.5" />
                        <span>{globalImageUsage?.remaining ?? Math.max(0, imageUsage.limit - imageUsage.used)}</span>
                    </div>
                )}

                {/* Right: Settings/Controls button */}
                <button
                    onClick={() => setMobileRightPanelOpen(true)}
                    className="flex items-center gap-2 px-3 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition-colors shadow-md"
                >
                    <Settings className="w-5 h-5" />
                    <span className="text-sm font-medium">{locale === 'vi' ? 'Cài đặt' : 'Settings'}</span>
                </button>
            </div>

            {/* Mobile Left Panel Overlay */}
            {mobileLeftPanelOpen && (
                <div className="lg:hidden fixed inset-0 z-50">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => setMobileLeftPanelOpen(false)}
                    />
                    {/* Panel */}
                    <div className="absolute left-0 top-0 bottom-0 w-[85%] max-w-[320px] bg-white shadow-2xl overflow-y-auto animate-slide-in-left">
                        {/* Header */}
                        <div className="sticky top-0 z-10 flex items-center justify-between p-4 bg-white border-b border-gray-200">
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-brand-500" />
                                {t('generativeFill.title')}
                            </h2>
                            <button
                                onClick={() => setMobileLeftPanelOpen(false)}
                                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                            >
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        {/* Tabs */}
                        <div className="flex border-b border-gray-200 bg-gray-50">
                            <button
                                onClick={() => setEditMode('single')}
                                className={`flex-1 px-4 py-3 text-sm font-medium transition-all ${editMode === 'single'
                                    ? 'text-brand-600 border-b-2 border-brand-500 bg-white'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {t('generativeFill.singleEdit')}
                            </button>
                            <button
                                onClick={() => setEditMode('batch')}
                                className={`flex-1 px-4 py-3 text-sm font-medium transition-all ${editMode === 'batch'
                                    ? 'text-brand-600 border-b-2 border-brand-500 bg-white'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {t('generativeFill.batchEdit')}
                            </button>
                        </div>

                        <div className="p-4">
                            {/* Image Usage Banner */}
                            {!usingPersonalKey && (
                                <div className="mb-4 p-4 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 text-white shadow-lg">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <Zap className="h-4 w-4" />
                                            <span className="text-sm font-semibold">{t('dashboard.imageUsageRemaining')}</span>
                                        </div>
                                        <span className="text-xs bg-white/25 px-2 py-0.5 rounded-full capitalize">{imageUsage.plan}</span>
                                    </div>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-2xl font-bold">{globalImageUsage?.remaining ?? Math.max(0, imageUsage.limit - imageUsage.used)}</span>
                                        <span className="text-sm text-white/80">/ {globalImageUsage?.limit ?? imageUsage.limit}</span>
                                    </div>
                                    <div className="mt-2 h-1.5 bg-white/20 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-white rounded-full transition-all"
                                            style={{ width: `${Math.min(100, ((globalImageUsage?.used ?? imageUsage.used) / (globalImageUsage?.limit ?? imageUsage.limit)) * 100)}%` }}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Features list */}
                            <div className="space-y-1.5">
                                {features.map((feature) => {
                                    const Icon = FEATURE_ICONS[feature.icon] || Sparkles;
                                    const isSelected = selectedFeature === feature.type;

                                    return (
                                        <button
                                            key={feature.type}
                                            onClick={() => {
                                                handleFeatureChange(feature.type);
                                                setMobileLeftPanelOpen(false);
                                            }}
                                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${isSelected
                                                ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-lg'
                                                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                                }`}
                                        >
                                            <div className={`p-2 rounded-lg ${isSelected ? 'bg-white/20' : 'bg-gray-100'}`}>
                                                <Icon className="w-4 h-4" />
                                            </div>
                                            <span>{locale === 'vi' ? feature.nameVi : feature.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Desktop Sidebar - Features (hidden on mobile) */}
            {showLeftPanel && (
                <div className="hidden lg:block w-56 xl:w-64 flex-shrink-0 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 overflow-y-auto shadow-xl">
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200/50 bg-white/50">
                        <button
                            onClick={() => setEditMode('single')}
                            className={`flex-1 px-4 py-3.5 text-sm font-medium transition-all duration-300 ${editMode === 'single'
                                ? 'text-brand-600 border-b-2 border-brand-500 bg-brand-50/50'
                                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                }`}
                        >
                            {t('generativeFill.singleEdit')}
                        </button>
                        <button
                            onClick={() => setEditMode('batch')}
                            className={`flex-1 px-4 py-3.5 text-sm font-medium transition-all duration-300 ${editMode === 'batch'
                                ? 'text-brand-600 border-b-2 border-brand-500 bg-brand-50/50'
                                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                }`}
                        >
                            {t('generativeFill.batchEdit')}
                        </button>
                    </div>

                    <div className="p-4">
                        {/* Image Usage Banner - Only show when not using personal key */}
                        {!usingPersonalKey && (
                            <div className="mb-4 p-4 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 text-white shadow-lg shadow-purple-500/25 transform hover:scale-[1.02] transition-all duration-300">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 bg-white/20 rounded-lg">
                                            <Zap className="h-4 w-4" />
                                        </div>
                                        <span className="text-sm font-semibold">{t('dashboard.imageUsageRemaining')}</span>
                                    </div>
                                    <span className="text-xs bg-white/25 px-2.5 py-1 rounded-full capitalize font-medium">{imageUsage.plan}</span>
                                </div>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-bold">{globalImageUsage?.remaining ?? Math.max(0, imageUsage.limit - imageUsage.used)}</span>
                                    <span className="text-sm text-white/80">/ {globalImageUsage?.limit ?? imageUsage.limit} {t('dashboard.usage.remaining')}</span>
                                </div>
                                <div className="mt-3 h-2 bg-white/20 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-white to-white/80 rounded-full transition-all duration-500 ease-out"
                                        style={{ width: `${Math.min(100, ((globalImageUsage?.used ?? imageUsage.used) / (globalImageUsage?.limit ?? imageUsage.limit)) * 100)}%` }}
                                    />
                                </div>
                                {(globalImageUsage?.used ?? imageUsage.used) / (globalImageUsage?.limit ?? imageUsage.limit) > 0.8 && (
                                    <Link href="/dashboard/billing" className="mt-3 block text-center text-xs bg-white text-purple-600 py-2 rounded-xl font-semibold hover:bg-purple-50 transition-all duration-200 shadow-sm">
                                        {t('billing.upgradeNow')}
                                    </Link>
                                )}
                            </div>
                        )}

                        <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-brand-500" />
                            {t('generativeFill.title')}
                        </h2>

                        <div className="space-y-1.5">
                            {features.map((feature) => {
                                const Icon = FEATURE_ICONS[feature.icon] || Sparkles;
                                const isSelected = selectedFeature === feature.type;

                                return (
                                    <button
                                        key={feature.type}
                                        onClick={() => handleFeatureChange(feature.type)}
                                        className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ${isSelected
                                            ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-lg shadow-brand-500/30'
                                            : 'text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 hover:shadow-md'
                                            }`}
                                    >
                                        <div className={`p-1.5 rounded-lg transition-colors ${isSelected ? 'bg-white/20' : 'bg-gray-100 group-hover:bg-brand-100'}`}>
                                            <Icon className={`w-4 h-4 ${isSelected ? '' : 'group-hover:text-brand-500'}`} />
                                        </div>
                                        <span>{locale === 'vi' ? feature.nameVi : feature.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content - Image Editor */}
            <div className="flex-1 flex min-w-0 overflow-hidden">
                {/* Image Preview Area */}
                <div
                    className={`flex-1 flex items-center justify-center p-4 md:p-6 lg:p-8 transition-colors min-w-0 ${isDragging ? 'bg-brand-50' : 'bg-gray-50'}`}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                >
                    {editMode === 'single' ? (
                        // Single Image Mode
                        originalImage ? (
                            <div className="relative max-w-full max-h-full group">
                                <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-black/20 ring-1 ring-white/50">
                                    <img
                                        src={originalImage}
                                        alt="Original"
                                        className="max-w-full max-h-[70vh] object-contain"
                                    />
                                    {/* Gradient overlay on hover */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                                </div>
                                <button
                                    onClick={() => setOriginalImage(null)}
                                    className="absolute top-3 right-3 p-2.5 bg-black/60 backdrop-blur-sm rounded-xl text-white hover:bg-black/80 transition-all duration-200 shadow-lg"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                                {/* Image info badge */}
                                <div className="absolute bottom-3 left-3 px-3 py-1.5 bg-black/60 backdrop-blur-sm rounded-lg text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300 lg:opacity-0 lg:group-hover:opacity-100">
                                    {locale === 'vi' ? 'Ảnh gốc' : 'Original Image'}
                                </div>
                            </div>
                        ) : (
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className={`w-full max-w-[280px] sm:max-w-sm md:max-w-md lg:max-w-lg aspect-[3/4] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 bg-white/80 backdrop-blur-sm shadow-xl px-4 ${isDragging
                                    ? 'border-brand-500 bg-brand-50/80 scale-105 shadow-brand-500/20'
                                    : 'border-gray-300 hover:border-brand-400 hover:shadow-2xl hover:scale-[1.02]'
                                    }`}
                            >
                                <div className={`p-4 sm:p-5 rounded-2xl mb-3 sm:mb-4 transition-all duration-300 ${isDragging ? 'bg-brand-100 scale-110' : 'bg-gradient-to-br from-gray-100 to-gray-50'}`}>
                                    <Upload className={`w-10 h-10 sm:w-12 sm:h-12 transition-all duration-300 ${isDragging ? 'text-brand-500' : 'text-gray-400'}`} />
                                </div>
                                <p className={`text-center font-semibold text-base sm:text-lg transition-colors px-2 ${isDragging ? 'text-brand-600' : 'text-gray-700'}`}>
                                    {isDragging
                                        ? t('generativeFill.dropImageHere')
                                        : t('generativeFill.dropImage')}
                                </p>
                                <p className="text-gray-500 text-xs sm:text-sm mt-2 text-center px-2">
                                    {t('generativeFill.imageFormats')}
                                </p>
                                {!isDragging && (
                                    <button className="mt-4 sm:mt-5 px-5 sm:px-6 py-2 sm:py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white rounded-xl font-semibold text-sm sm:text-base transition-all duration-200 shadow-lg shadow-brand-500/30 hover:shadow-xl hover:shadow-brand-500/40">
                                        {t('generativeFill.selectImageButton')}
                                    </button>
                                )}
                            </div>
                        )
                    ) : (
                        // Batch Mode
                        <div className="w-full h-full flex flex-col bg-gradient-to-br from-gray-50 to-gray-100 min-w-0">
                            {/* Control Bar */}
                            <div className="flex flex-wrap items-center justify-center gap-2 p-4 bg-white/80 backdrop-blur-sm border-b border-gray-200/50 shadow-sm">
                                {/* Add Image Button */}
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white rounded-xl font-semibold transition-all duration-200 text-sm shadow-lg shadow-brand-500/25 hover:shadow-xl hover:shadow-brand-500/30"
                                >
                                    <Upload className="w-4 h-4" />
                                    <span>{locale === 'vi' ? 'Thêm ảnh' : 'Add Images'}</span>
                                </button>

                                {/* Divider */}
                                <div className="h-8 w-px bg-gray-300 hidden sm:block" />

                                {/* Select All Button */}
                                <button
                                    onClick={handleSelectAllBatch}
                                    className="flex items-center gap-2 px-3.5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={originalImages.length === 0}
                                >
                                    <Check className="w-4 h-4" />
                                    <span className="hidden sm:inline">{locale === 'vi' ? 'Chọn tất cả' : 'Select All'}</span>
                                </button>

                                {/* Deselect Button */}
                                <button
                                    onClick={handleDeselectAllBatch}
                                    className="flex items-center gap-2 px-3.5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={selectedBatchImages.size === 0}
                                >
                                    <X className="w-4 h-4" />
                                    <span className="hidden sm:inline">{locale === 'vi' ? 'Bỏ chọn' : 'Deselect'}</span>
                                </button>

                                {/* Divider */}
                                <div className="h-8 w-px bg-gray-300 hidden sm:block" />

                                {/* Delete All Button */}
                                <button
                                    onClick={handleDeleteAllBatch}
                                    className="flex items-center gap-2 px-3.5 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-medium transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={originalImages.length === 0}
                                >
                                    <Trash2 className="w-4 h-4" />
                                    <span className="hidden sm:inline">{locale === 'vi' ? 'Xóa tất cả' : 'Delete All'}</span>
                                </button>

                                {/* Download All Button */}
                                <button
                                    onClick={handleDownloadAllBatch}
                                    className="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-xl font-medium transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={originalImages.length === 0}
                                >
                                    <Download className="w-4 h-4" />
                                    <span className="hidden sm:inline">{locale === 'vi' ? 'Tải tất cả' : 'Download All'}</span>
                                </button>

                                {/* Selected count badge */}
                                {selectedBatchImages.size > 0 && (
                                    <div className="px-3 py-1.5 bg-brand-100 text-brand-700 rounded-full text-sm font-semibold">
                                        {selectedBatchImages.size} {locale === 'vi' ? 'đã chọn' : 'selected'}
                                    </div>
                                )}
                            </div>

                            {/* Images Grid */}
                            <div className="flex-1 overflow-y-auto p-4 md:p-6">
                                {originalImages.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                                        {originalImages.map((img, index) => {
                                            const isSelected = selectedBatchImages.has(index);
                                            return (
                                                <div key={index} className="relative group flex flex-col">
                                                    {/* Image Container with Checkbox */}
                                                    <div className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all duration-200 cursor-pointer shadow-md hover:shadow-xl ${isSelected ? 'border-brand-500 ring-2 ring-brand-500/30 scale-[0.98]' : 'border-white/50 hover:border-brand-300'}`}
                                                        onClick={(e) => {
                                                            // Don't open if clicking checkbox
                                                            if ((e.target as HTMLElement).closest('button')) return;
                                                            setFullScreenImageIndex(index);
                                                            setShowOriginalInFullScreen(false);
                                                        }}
                                                    >
                                                        {/* Checkbox at top-left */}
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleToggleBatchImageSelection(index);
                                                            }}
                                                            className={`absolute top-2 left-2 z-10 w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all duration-200 shadow-md ${isSelected
                                                                ? 'bg-brand-500 border-brand-500 scale-110'
                                                                : 'bg-white/90 backdrop-blur-sm border-gray-300 hover:border-brand-400 hover:bg-brand-50'
                                                                }`}
                                                        >
                                                            {isSelected && (
                                                                <Check className="w-4 h-4 text-white" />
                                                            )}
                                                        </button>

                                                        {/* Image number badge */}
                                                        <div className="absolute top-2 right-2 z-10 px-2 py-1 bg-black/60 backdrop-blur-sm rounded-lg text-white text-xs font-semibold">
                                                            #{index + 1}
                                                        </div>

                                                        <img
                                                            src={img}
                                                            alt={`Image ${index + 1}`}
                                                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                        />

                                                        {/* Edited indicator */}
                                                        {editedImages.has(index) && (
                                                            <div className="absolute bottom-2 left-2 z-10 px-2 py-1 bg-emerald-500/90 backdrop-blur-sm rounded-lg text-white text-xs font-semibold flex items-center gap-1">
                                                                <Check className="w-3 h-3" />
                                                                {locale === 'vi' ? 'Đã sửa' : 'Edited'}
                                                            </div>
                                                        )}

                                                        {/* Hover overlay */}
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                                                    </div>

                                                    {/* Control Buttons Below Image */}
                                                    <div className="flex items-center justify-center gap-1.5 mt-2">
                                                        {/* View Original/Edited Toggle Button - Only show if image has been edited */}
                                                        {editedImages.has(index) && (
                                                            <button
                                                                onClick={() => {
                                                                    setFullScreenImageIndex(index);
                                                                    setShowOriginalInFullScreen(true);
                                                                }}
                                                                className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-lg transition-all duration-200 hover:scale-105"
                                                                title={locale === 'vi' ? 'Xem ảnh gốc' : 'View original'}
                                                            >
                                                                <Eye className="w-4 h-4" />
                                                            </button>
                                                        )}

                                                        {/* Regenerate Image Button */}
                                                        <button
                                                            onClick={() => handleRegenerateBatchImage(index)}
                                                            disabled={isProcessing}
                                                            className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
                                                            title={locale === 'vi' ? 'Tạo mới' : 'Regenerate'}
                                                        >
                                                            {isProcessing ? (
                                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                            ) : (
                                                                <RefreshCw className="w-4 h-4" />
                                                            )}
                                                        </button>

                                                        {/* Download Button */}
                                                        <button
                                                            onClick={() => handleDownloadBatchImage(index)}
                                                            className="p-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-600 rounded-lg transition-all duration-200 hover:scale-105"
                                                            title={locale === 'vi' ? 'Tải ảnh' : 'Download image'}
                                                        >
                                                            <Download className="w-4 h-4" />
                                                        </button>

                                                        {/* Delete Button */}
                                                        <button
                                                            onClick={() => handleDeleteBatchImage(index)}
                                                            className="p-2 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg transition-all duration-200 hover:scale-105"
                                                            title={locale === 'vi' ? 'Xóa ảnh' : 'Delete image'}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {/* Add More Images Button */}
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className="aspect-square border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-brand-400 hover:bg-brand-50/50 bg-white/80 backdrop-blur-sm transition-all duration-200 hover:scale-[1.02] shadow-md hover:shadow-lg"
                                        >
                                            <div className="p-3 bg-gray-100 rounded-xl">
                                                <Upload className="w-6 h-6 text-gray-400" />
                                            </div>
                                            <span className="text-xs text-gray-500 font-medium">{locale === 'vi' ? 'Thêm ảnh' : 'Add more'}</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div
                                        onClick={() => fileInputRef.current?.click()}
                                        className={`w-full h-full min-h-[300px] sm:min-h-[400px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 bg-white/80 backdrop-blur-sm shadow-xl mx-4 my-4 sm:m-0 ${isDragging
                                            ? 'border-brand-500 bg-brand-50/80 scale-[1.02] shadow-brand-500/20'
                                            : 'border-gray-300 hover:border-brand-400 hover:shadow-2xl'
                                            }`}
                                    >
                                        <div className={`p-4 sm:p-6 rounded-2xl mb-3 sm:mb-4 transition-all duration-300 ${isDragging ? 'bg-brand-100 scale-110' : 'bg-gradient-to-br from-gray-100 to-gray-50'}`}>
                                            <Upload className={`w-10 h-10 sm:w-14 sm:h-14 transition-all duration-300 ${isDragging ? 'text-brand-500' : 'text-gray-400'}`} />
                                        </div>
                                        <p className={`text-center font-bold text-lg sm:text-xl transition-colors px-4 ${isDragging ? 'text-brand-600' : 'text-gray-700'}`}>
                                            {isDragging
                                                ? (locale === 'vi' ? 'Thả ảnh vào đây' : 'Drop images here')
                                                : t('generativeFill.dropMultipleImages')}
                                        </p>
                                        <p className="text-gray-500 text-xs sm:text-sm mt-2 max-w-md text-center px-4">
                                            {t('generativeFill.batchDescription')}
                                        </p>
                                        {!isDragging && (
                                            <button className="mt-4 sm:mt-6 px-6 sm:px-8 py-2.5 sm:py-3 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white rounded-xl font-semibold text-sm sm:text-base transition-all duration-200 shadow-lg shadow-brand-500/30 hover:shadow-xl hover:shadow-brand-500/40 hover:scale-105">
                                                {locale === 'vi' ? 'Chọn nhiều ảnh' : 'Select Multiple Images'}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Mobile Right Panel Overlay */}
                {mobileRightPanelOpen && (
                    <div className="lg:hidden fixed inset-0 z-50">
                        {/* Backdrop */}
                        <div
                            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                            onClick={() => setMobileRightPanelOpen(false)}
                        />
                        {/* Panel */}
                        <div className="absolute right-0 top-0 bottom-0 w-[90%] max-w-[360px] bg-white shadow-2xl overflow-y-auto animate-slide-in-right">
                            {/* Header */}
                            <div className="sticky top-0 z-10 flex items-center justify-between p-4 bg-white border-b border-gray-200">
                                <h2 className="text-lg font-bold text-gray-900">{locale === 'vi' ? 'Cài đặt' : 'Settings'}</h2>
                                <button
                                    onClick={() => setMobileRightPanelOpen(false)}
                                    className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                                >
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>

                            {/* Content - same as desktop right panel */}
                            <div className="p-4 space-y-4">
                                {/* Upload Button */}
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full py-3 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white rounded-xl font-semibold transition-all shadow-lg flex items-center justify-center gap-2"
                                >
                                    <Upload className="w-4 h-4" />
                                    {t('generativeFill.chooseImage')}
                                </button>

                                {/* AI Model Selection (simplified for mobile) */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('generativeFill.aiModel')}
                                    </label>
                                    <select
                                        value={aiModel}
                                        onChange={(e) => setAiModel(e.target.value)}
                                        className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                                    >
                                        {AI_MODELS.map(model => (
                                            <option key={model.value} value={model.value}>
                                                {model.label} ({model.provider === 'openai' ? 'OpenAI' : 'Google'})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Prompt Input */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('generativeFill.prompt')}
                                    </label>
                                    <textarea
                                        value={prompt}
                                        onChange={(e) => setPrompt(e.target.value)}
                                        placeholder={t('generativeFill.promptPlaceholder')}
                                        className="w-full h-32 px-3 py-2.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 resize-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                                        rows={4}
                                    />
                                </div>

                                {/* Aspect Ratio */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('generativeFill.aspectRatio')}
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {ASPECT_RATIOS.map((ratio) => (
                                            <button
                                                key={ratio.value}
                                                onClick={() => setAspectRatio(ratio.value)}
                                                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${aspectRatio === ratio.value
                                                    ? 'bg-brand-500 text-white'
                                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {ratio.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Generate Button (sticky bottom) */}
                            <div className="sticky bottom-0 p-4 bg-white border-t border-gray-200">
                                <Button
                                    onClick={() => {
                                        setMobileRightPanelOpen(false);
                                        handleProcess();
                                    }}
                                    disabled={isProcessing || (editMode === 'single' ? !originalImage : originalImages.length === 0)}
                                    className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 rounded-xl font-bold shadow-lg"
                                >
                                    {isProcessing ? (
                                        <div className="flex items-center justify-center gap-2">
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            <span>{Math.round(processingProgress)}%</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2">
                                            <Sparkles className="w-5 h-5" />
                                            <span>{t('generativeFill.generate')}</span>
                                        </div>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Mobile Floating Action Button - Quick Generate */}
                {!mobileLeftPanelOpen && !mobileRightPanelOpen && (editMode === 'single' ? originalImage : originalImages.length > 0) && (
                    <div className="lg:hidden fixed bottom-6 right-6 z-40 animate-fade-in-up">
                        <button
                            onClick={handleProcess}
                            disabled={isProcessing}
                            className={`flex items-center gap-3 px-6 py-4 rounded-2xl font-bold text-white shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 ${isProcessing
                                    ? 'bg-gradient-to-r from-gray-400 to-gray-500'
                                    : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-emerald-500/40'
                                }`}
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-6 h-6 animate-spin" />
                                    <span>{Math.round(processingProgress)}%</span>
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-6 h-6" />
                                    <span>{t('generativeFill.generate')}</span>
                                </>
                            )}
                        </button>
                    </div>
                )}

                {/* Desktop Right Panel - Controls (hidden on mobile) */}
                {showRightPanel && (
                    <div className="hidden lg:flex w-72 xl:w-80 flex-shrink-0 bg-white/80 backdrop-blur-xl border-l border-gray-200/50 flex-col overflow-hidden shadow-xl">
                        {/* Sticky Top Section - Upload Button & AI Model */}
                        <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-gray-200/50 p-4 space-y-4">
                            {/* Upload Button */}
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white rounded-xl font-semibold transition-all duration-200 shadow-lg shadow-brand-500/25 hover:shadow-xl hover:shadow-brand-500/30 flex items-center justify-center gap-2"
                            >
                                <Upload className="w-4 h-4" />
                                {t('generativeFill.chooseImage')}
                            </button>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                multiple={editMode === 'batch'}
                                className="hidden"
                                onChange={(e) => editMode === 'batch' ? handleBatchImageUpload(e) : handleImageUpload(e, 'original')}
                            />

                            {/* AI Model Selection */}
                            <div>
                                <label className="block text-sm text-gray-600 mb-2">
                                    {t('generativeFill.aiModel')}
                                </label>
                                <div className="relative" ref={modelDropdownRef}>
                                    <button
                                        onClick={() => !loadingProviders && AI_MODELS.length > 0 && setShowModelDropdown(!showModelDropdown)}
                                        disabled={loadingProviders || AI_MODELS.length === 0}
                                        className={`w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 ${(loadingProviders || AI_MODELS.length === 0) ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    >
                                        {loadingProviders ? (
                                            <div className="flex items-center gap-2">
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span className="text-gray-500">{locale === 'vi' ? 'Đang tải...' : 'Loading...'}</span>
                                            </div>
                                        ) : AI_MODELS.length === 0 ? (
                                            <span className="text-amber-600">{locale === 'vi' ? 'Chưa có API key hoạt động' : 'No working API key'}</span>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <span>{AI_MODELS.find(m => m.value === aiModel)?.label || AI_MODELS[0]?.label}</span>
                                                <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${(AI_MODELS.find(m => m.value === aiModel)?.provider || AI_MODELS[0]?.provider) === 'openai'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-blue-100 text-blue-700'
                                                    }`}>
                                                    {(AI_MODELS.find(m => m.value === aiModel)?.provider || AI_MODELS[0]?.provider) === 'openai' ? 'OpenAI' : 'Google'}
                                                </span>
                                                {AI_MODELS.find(m => m.value === aiModel)?.tier === 'pro' && (
                                                    <span className="rounded px-1.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">
                                                        PRO
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                        <ChevronDown className={`w-4 h-4 transition-transform ${showModelDropdown ? 'rotate-180' : ''}`} />
                                    </button>
                                    {showModelDropdown && AI_MODELS.length > 0 && (
                                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-80 overflow-y-auto">
                                            {/* Group by provider */}
                                            {['gemini', 'openai'].map(provider => {
                                                const providerModels = AI_MODELS.filter(m => m.provider === provider);
                                                if (providerModels.length === 0) return null;

                                                return (
                                                    <div key={provider}>
                                                        {/* Provider header */}
                                                        <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 sticky top-0">
                                                            <span className="text-xs font-semibold text-gray-500 uppercase">
                                                                {provider === 'openai' ? 'OpenAI' : 'Google Gemini'}
                                                            </span>
                                                        </div>
                                                        {/* Models */}
                                                        {providerModels.map((model) => (
                                                            <button
                                                                key={model.value}
                                                                onClick={() => {
                                                                    setAiModel(model.value);
                                                                    setShowModelDropdown(false);
                                                                }}
                                                                className={`w-full text-left px-3 py-2.5 transition-colors ${aiModel === model.value ? 'bg-brand-50' : 'hover:bg-gray-50'}`}
                                                            >
                                                                <div className="flex items-center justify-between">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={`font-medium ${aiModel === model.value ? 'text-brand-600' : 'text-gray-900'}`}>
                                                                            {model.label}
                                                                        </span>
                                                                        {model.tier === 'pro' && (
                                                                            <span className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-amber-100 text-amber-700">
                                                                                PRO
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {aiModel === model.value && <Check className="w-4 h-4 text-brand-500" />}
                                                                </div>
                                                                <p className="text-xs text-gray-500 mt-0.5">{model.description}</p>
                                                            </button>
                                                        ))}
                                                    </div>
                                                );
                                            })}

                                            {/* Show unavailable providers */}
                                            {!availableProviders.openai && (
                                                <div className="px-3 py-3 bg-gray-50 border-t border-gray-100">
                                                    <p className="text-xs text-gray-500">
                                                        {locale === 'vi'
                                                            ? 'Thêm OpenAI API key để sử dụng DALL-E, GPT-Image →'
                                                            : 'Add OpenAI API key to use DALL-E, GPT-Image →'}{' '}
                                                        <a href="/dashboard/settings" className="text-brand-500 hover:underline">
                                                            {locale === 'vi' ? 'Cài đặt' : 'Settings'}
                                                        </a>
                                                    </p>
                                                </div>
                                            )}
                                            {!availableProviders.gemini && (
                                                <div className="px-3 py-3 bg-gray-50 border-t border-gray-100">
                                                    <p className="text-xs text-gray-500">
                                                        {locale === 'vi'
                                                            ? 'Thêm Gemini API key để sử dụng Gemini Image →'
                                                            : 'Add Gemini API key to use Gemini Image →'}{' '}
                                                        <a href="/dashboard/settings" className="text-brand-500 hover:underline">
                                                            {locale === 'vi' ? 'Cài đặt' : 'Settings'}
                                                        </a>
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                {/* Warning when no API key available */}
                                {!loadingProviders && AI_MODELS.length === 0 && (
                                    <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                                        <p className="text-sm text-amber-800">
                                            {locale === 'vi'
                                                ? 'Bạn cần thêm API key để sử dụng tính năng này.'
                                                : 'You need to add an API key to use this feature.'}
                                            {' '}
                                            <a href="/dashboard/settings" className="font-medium text-amber-900 underline hover:text-amber-700">
                                                {locale === 'vi' ? 'Đi tới Cài đặt' : 'Go to Settings'}
                                            </a>
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Scrollable Content Section */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-6">
                            {/* Prompt Input */}
                            <div>
                                {selectedFeature === 'background-replace' ? (
                                    <BackgroundReplaceOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                    />
                                ) : selectedFeature === 'generative-fill' ? (
                                    <>
                                        <GenerativeFillOptions
                                            prompt={prompt}
                                            onPromptChange={setPrompt}
                                        />
                                        <div className="mt-4">
                                            <GenerativeFillAIAssistant
                                                prompt={prompt}
                                                onPromptChange={setPrompt}
                                            />
                                        </div>
                                    </>
                                ) : selectedFeature === 'outfit-change' ? (
                                    <OutfitChangeOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                        referenceImage={referenceImage}
                                        onReferenceImageChange={setReferenceImage}
                                        shapeOption={outfitShapeOption}
                                        onShapeOptionChange={setOutfitShapeOption}
                                        category="outfitChange"
                                    />
                                ) : selectedFeature === 'hairstyle-change' ? (
                                    <HairstyleChangeOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                        referenceImage={referenceImage}
                                        onReferenceImageChange={setReferenceImage}
                                    />
                                ) : selectedFeature === 'id-photo-edit' ? (
                                    <IDPhotoEditOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                        referenceImage={referenceImage}
                                        onReferenceImageChange={setReferenceImage}
                                        additionalParams={idPhotoAdditionalParams}
                                        onAdditionalParamsChange={setIdPhotoAdditionalParams}
                                    />
                                ) : selectedFeature === 'baby-studio' ? (
                                    <BabyStudioOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                    />
                                ) : selectedFeature === 'photo-restore' ? (
                                    <PhotoRestoreOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                        originalImage={originalImage}
                                        additionalParams={photoRestoreAdditionalParams}
                                        onAdditionalParamsChange={setPhotoRestoreAdditionalParams}
                                    />
                                ) : selectedFeature === 'pose-studio' ? (
                                    <PoseStudioOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                        additionalParams={poseStudioAdditionalParams}
                                        onAdditionalParamsChange={setPoseStudioAdditionalParams}
                                    />
                                ) : selectedFeature === 'trend-ai' ? (
                                    <TrendAIOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                        referenceImage={referenceImage}
                                        onReferenceImageChange={setReferenceImage}
                                        additionalParams={trendAIAdditionalParams}
                                        onAdditionalParamsChange={setTrendAIAdditionalParams}
                                    />
                                ) : isGenericWithOptions && currentFeature?.internalComponents?.[0] ? (
                                    <TrendAIOptions
                                        prompt={prompt}
                                        onPromptChange={setPrompt}
                                        referenceImage={referenceImage}
                                        onReferenceImageChange={setReferenceImage}
                                        additionalParams={genericFeatureParams[selectedFeature] ?? { selectedTrends: [] }}
                                        onAdditionalParamsChange={(p) => setGenericFeatureParams((prev) => ({ ...prev, [selectedFeature]: p }))}
                                        category={kebabToCamel(selectedFeature)}
                                        component={currentFeature.internalComponents[0].value}
                                        sectionLabel={{
                                            vi: `${currentFeature.internalComponents[0].labelVi} (có thể chọn nhiều)`,
                                            en: `${currentFeature.internalComponents[0].labelEn} (multiple choice)`,
                                        }}
                                    />
                                ) : (
                                    <>
                                        <label className="block text-sm text-gray-600 mb-2">
                                            {t('generativeFill.prompt')}
                                        </label>
                                        <textarea
                                            value={prompt}
                                            onChange={(e) => setPrompt(e.target.value)}
                                            placeholder={t('generativeFill.promptPlaceholder')}
                                            className="w-full h-48 min-h-[192px] px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 resize-y focus:outline-none focus:border-brand-500"
                                            rows={8}
                                        />
                                    </>
                                )}
                            </div>

                            {/* Reference Image (for background-replace it's optional, for other features check requiresReference) */}
                            {/* Outfit-change, hairstyle-change, id-photo-edit, pose-studio, trend-ai, and generic Trend-like features have their own reference image upload or don't require it */}
                            {(selectedFeature === 'background-replace' || (currentFeature?.requiresReference && selectedFeature !== 'outfit-change' && selectedFeature !== 'hairstyle-change' && selectedFeature !== 'id-photo-edit' && selectedFeature !== 'pose-studio' && selectedFeature !== 'trend-ai' && !isGenericWithOptions)) && (
                                <div>
                                    <label className="block text-sm text-gray-600 mb-2">
                                        {selectedFeature === 'background-replace'
                                            ? (locale === 'vi' ? 'Ảnh nền tham chiếu (Tùy chọn)' : 'Background Reference Image (Optional)')
                                            : t('generativeFill.referenceImage')}
                                        {selectedFeature === 'background-replace' && (
                                            <span className="ml-1 text-xs text-gray-500">
                                                ({locale === 'vi' ? 'Nếu có, sẽ dùng làm nền cho ảnh' : 'If provided, will be used as background'})
                                            </span>
                                        )}
                                    </label>
                                    {referenceImage ? (
                                        <div className="relative">
                                            <img
                                                src={referenceImage}
                                                alt="Reference"
                                                className="w-full h-32 object-cover rounded-lg"
                                            />
                                            <button
                                                onClick={() => setReferenceImage(null)}
                                                className="absolute top-1 right-1 p-1 bg-gray-900/80 rounded-full text-white"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => refInputRef.current?.click()}
                                            className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-500 hover:border-brand-500 transition-colors"
                                        >
                                            <Upload className="w-6 h-6 mb-2" />
                                            <span className="text-sm">
                                                {selectedFeature === 'background-replace'
                                                    ? t('generativeFill.uploadBackgroundReference')
                                                    : t('generativeFill.dropReference')}
                                            </span>
                                        </button>
                                    )}
                                    <input
                                        ref={refInputRef}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => handleImageUpload(e, 'reference')}
                                    />
                                </div>
                            )}

                            {/* Number of Images - Temporarily commented out */}
                            {/* <div>
                            <label className="block text-sm text-gray-600 mb-2">
                                {t('generativeFill.numImages')}
                            </label>
                            <div className="flex gap-2">
                                {[1, 2, 3, 4].map((num) => (
                                    <button
                                        key={num}
                                        onClick={() => setNumImages(num)}
                                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${numImages === num
                                            ? 'bg-brand-500 text-white'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                            }`}
                                    >
                                        {num}
                                    </button>
                                ))}
                            </div>
                        </div> */}

                            {/* Advanced Options - Only for Background Replace */}
                            {selectedFeature === 'background-replace' && (
                                <div>
                                    <label className="block text-sm text-gray-600 mb-2">
                                        {t('generativeFill.advancedOptions')}
                                    </label>
                                    <AdvancedOptions
                                        options={advancedOptions}
                                        onChange={(newOptions) => setAdvancedOptions(newOptions)}
                                        category="backgroundReplace"
                                        onQuickActionsLoaded={setQuickActionsData}
                                    />
                                </div>
                            )}

                            {/* Aspect Ratio */}
                            <div>
                                <label className="block text-sm text-gray-600 mb-2">
                                    {t('generativeFill.aspectRatio')}
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {ASPECT_RATIOS.map((ratio) => (
                                        <button
                                            key={ratio.value}
                                            onClick={() => setAspectRatio(ratio.value)}
                                            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${aspectRatio === ratio.value
                                                ? 'bg-brand-500 text-white'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                }`}
                                        >
                                            {ratio.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Keyboard Shortcuts */}
                            <div className="p-4 bg-gradient-to-r from-gray-50 to-gray-100/50 rounded-xl border border-gray-200/50">
                                <p className="text-xs font-semibold text-gray-600 mb-3 uppercase tracking-wide">{locale === 'vi' ? 'Phím tắt' : 'Shortcuts'}</p>
                                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                                    <div className="flex items-center gap-2">
                                        <kbd className="px-2 py-1 bg-white border border-gray-200 rounded-md font-mono text-gray-700 shadow-sm">F</kbd>
                                        <span>{t('generativeFill.fullscreen')}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <kbd className="px-2 py-1 bg-white border border-gray-200 rounded-md font-mono text-gray-700 shadow-sm">Tab</kbd>
                                        <span>{t('generativeFill.hidePanel')}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <kbd className="px-2 py-1 bg-white border border-gray-200 rounded-md font-mono text-gray-700 shadow-sm">Enter</kbd>
                                        <span>{t('generativeFill.generateShortcut')}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <kbd className="px-2 py-1 bg-white border border-gray-200 rounded-md font-mono text-gray-700 shadow-sm">Space</kbd>
                                        <span>{t('generativeFill.viewOriginal')}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Sticky Bottom Section - Generate Button */}
                        <div className="sticky bottom-0 z-10 bg-white/90 backdrop-blur-sm border-t border-gray-200/50 p-4">
                            <div className="space-y-3">
                                <Button
                                    onClick={handleProcess}
                                    disabled={isProcessing || (editMode === 'single' ? !originalImage : originalImages.length === 0)}
                                    className="w-full py-3.5 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-600 hover:via-emerald-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden rounded-xl font-bold shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 transition-all duration-300 transform hover:scale-[1.02] disabled:hover:scale-100"
                                >
                                    {isProcessing ? (
                                        <div className="flex items-center justify-center gap-2">
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            <span>{t('generativeFill.processing')} {Math.round(processingProgress)}%</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2">
                                            <Sparkles className="w-5 h-5" />
                                            <span>{t('generativeFill.generate')}</span>
                                        </div>
                                    )}
                                </Button>
                                {/* Progress Bar */}
                                {isProcessing && (
                                    <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden shadow-inner">
                                        <div
                                            className="bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 h-2.5 rounded-full transition-all duration-200 ease-out relative"
                                            style={{ width: `${processingProgress}%` }}
                                        >
                                            {/* Shimmer effect */}
                                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Results Modal */}
            {resultImages.length > 0 && (
                <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 md:p-8">
                    <div className={`bg-white rounded-2xl w-full overflow-hidden flex flex-col shadow-2xl ${compareMode === 'side-by-side' ? 'max-w-6xl max-h-[98vh] sm:max-h-[95vh]' : 'max-w-4xl max-h-[98vh] sm:max-h-[90vh]'}`}>
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 md:p-5 border-b border-gray-200/50 flex-shrink-0 bg-gradient-to-r from-gray-50 to-white gap-3">
                            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                                <div className="flex items-center gap-2">
                                    <div className="p-1.5 sm:p-2 bg-gradient-to-br from-brand-500 to-brand-600 rounded-lg sm:rounded-xl shadow-lg shadow-brand-500/30">
                                        <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                                    </div>
                                    <h3 className="text-base sm:text-lg font-bold text-gray-900">
                                        {t('generativeFill.results')} <span className="text-brand-500">({resultImages.length})</span>
                                    </h3>
                                </div>
                                {/* Compare Mode Buttons - Hidden on very small screens */}
                                <div className="hidden sm:flex items-center gap-1 bg-gray-100 rounded-xl p-1.5 shadow-inner">
                                    <button
                                        onClick={() => setCompareMode('off')}
                                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${compareMode === 'off'
                                            ? 'bg-white text-gray-900 shadow-md'
                                            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                                            }`}
                                    >
                                        {t('generativeFill.resultsTab')}
                                    </button>
                                    <button
                                        onClick={() => setCompareMode('slider')}
                                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${compareMode === 'slider'
                                            ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-md'
                                            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                                            }`}
                                    >
                                        <ArrowLeftRight className="w-3.5 h-3.5" />
                                        {t('generativeFill.sliderCompare')}
                                    </button>
                                    <button
                                        onClick={() => setCompareMode('side-by-side')}
                                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${compareMode === 'side-by-side'
                                            ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-md'
                                            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                                            }`}
                                    >
                                        <Layers className="w-3.5 h-3.5" />
                                        {t('generativeFill.sideBySide')}
                                    </button>
                                </div>
                                {/* Action buttons for single image */}
                                {resultImages.length === 1 && (
                                    <>
                                        {/* Save Button */}
                                        <button
                                            onClick={() => {
                                                const firstImage = resultImages[0];
                                                if (!firstImage.isSaved) {
                                                    handleSaveToHistory(firstImage.url, 0);
                                                }
                                            }}
                                            disabled={resultImages[0]?.isSaved || savingIndex === 0}
                                            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-lg ${resultImages[0]?.isSaved
                                                ? 'bg-emerald-100 text-emerald-700 cursor-default'
                                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                                }`}
                                            title={resultImages[0]?.isSaved ? t('image.saved') : t('image.saveToHistory')}
                                        >
                                            {savingIndex === 0 ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <Save className="w-4 h-4" />
                                            )}
                                            <span>{resultImages[0]?.isSaved ? (locale === 'vi' ? 'Đã lưu' : 'Saved') : (locale === 'vi' ? 'Lưu' : 'Save')}</span>
                                        </button>
                                        {/* Download Button */}
                                        <button
                                            onClick={() => handleDownload(resultImages[0].url, 0)}
                                            className="px-3 sm:px-4 py-2 sm:py-2.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 sm:gap-2 shadow-md hover:shadow-lg"
                                            title={t('common.download')}
                                        >
                                            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                            <span className="hidden xs:inline">{locale === 'vi' ? 'Tải xuống' : 'Download'}</span>
                                        </button>
                                        {/* Continue Editing Button */}
                                        {editMode === 'single' && (
                                            <button
                                                onClick={() => {
                                                    setSelectedImageIndex(0);
                                                    setSelectedResultIndices(new Set([0]));
                                                    handleUseSelectedImages();
                                                }}
                                                className="px-3 sm:px-4 py-2 sm:py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 rounded-xl text-white hover:from-brand-600 hover:to-brand-700 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold transition-all duration-200 shadow-lg shadow-brand-500/30 hover:shadow-xl"
                                            >
                                                <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                <span className="hidden xs:inline">{t('generativeFill.useImage')}</span>
                                            </button>
                                        )}
                                    </>
                                )}
                                {/* Download All Button - Show when multiple images */}
                                {resultImages.length > 1 && (
                                    <button
                                        onClick={handleDownloadAll}
                                        className="px-3 sm:px-4 py-2 sm:py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl text-white hover:from-emerald-600 hover:to-teal-700 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold transition-all duration-200 shadow-lg shadow-emerald-500/30 hover:shadow-xl"
                                        title={t('generativeFill.downloadAll')}
                                    >
                                        <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        <span className="hidden sm:inline">{t('generativeFill.downloadAll')}</span>
                                    </button>
                                )}
                                {/* Use Selected Button - Batch mode */}
                                {editMode === 'batch' && selectedResultIndices.size > 0 && (
                                    <button
                                        onClick={handleUseSelectedImages}
                                        className="px-3 sm:px-4 py-2 sm:py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 rounded-xl text-white hover:from-brand-600 hover:to-brand-700 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold transition-all duration-200 shadow-lg shadow-brand-500/30 hover:shadow-xl"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        <span className="hidden sm:inline">{t('generativeFill.useSelected') || `Use Selected (${selectedResultIndices.size})`}</span>
                                        <span className="sm:hidden">{selectedResultIndices.size}</span>
                                    </button>
                                )}
                                {/* Use All Button */}
                                <button
                                    onClick={handleUseAllImages}
                                    className="px-3 sm:px-4 py-2 sm:py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 rounded-xl text-white hover:from-orange-600 hover:to-amber-600 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold transition-all duration-200 shadow-lg shadow-orange-500/30 hover:shadow-xl"
                                    title={t('generativeFill.useAll')}
                                >
                                    <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                    <span className="hidden sm:inline">{t('generativeFill.useAll')}</span>
                                </button>
                            </div>
                            <button
                                onClick={() => {
                                    setResultImages([]);
                                    setSelectedImageIndex(null);
                                    setSelectedResultIndices(new Set());
                                    setCompareMode('off');
                                    setSliderPositions({});
                                }}
                                className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 rounded-xl hover:bg-gray-100 transition-all duration-200 flex-shrink-0"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Content - Image Grid */}
                        <div className="p-4 md:p-6 overflow-y-auto flex-1 bg-gradient-to-b from-gray-50 to-white">
                            <div className={`grid gap-6 ${resultImages.length === 1 ? 'grid-cols-1 max-w-xl mx-auto' : 'grid-cols-1 md:grid-cols-2'}`}>
                                {resultImages.map((image, index) => {
                                    const isSelected = selectedResultIndices.has(index);
                                    // Determine the correct original image for comparison
                                    let beforeImage: string | null = null;
                                    if (image.originalIndex !== undefined && image.originalIndex >= 0 && image.originalIndex < originalImages.length) {
                                        // Batch mode: use the originalIndex to get the correct original image
                                        beforeImage = originalImages[image.originalIndex];
                                    } else if (editMode === 'single' && originalImage) {
                                        // Single mode: use the single original image
                                        beforeImage = originalImage;
                                    } else if (editMode === 'batch' && originalImages.length > 0) {
                                        // Batch mode fallback: use first image if originalIndex is missing
                                        beforeImage = originalImages[0];
                                    }
                                    const sliderPos = sliderPositions[index] ?? 50;
                                    return (
                                        <div
                                            key={index}
                                            className={`flex flex-col gap-3 bg-white rounded-2xl p-4 shadow-lg hover:shadow-xl transition-all duration-300 ${selectedImageIndex === index ? 'ring-2 ring-brand-500 ring-offset-2' : ''} ${isSelected ? 'ring-2 ring-emerald-500 ring-offset-2' : ''}`}
                                        >
                                            {/* Image Section - Separated from button */}
                                            <div
                                                className="relative"
                                                onClick={() => setSelectedImageIndex(index)}
                                            >
                                                {editMode === 'batch' && (
                                                    <div className="absolute top-3 left-3 z-30">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                handleToggleResultSelection(index);
                                                            }}
                                                            className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all duration-200 pointer-events-auto shadow-lg ${isSelected
                                                                ? 'bg-emerald-500 border-emerald-500 scale-110'
                                                                : 'bg-white/90 backdrop-blur-sm border-gray-300 hover:border-emerald-400 hover:bg-emerald-50'
                                                                }`}
                                                        >
                                                            {isSelected && (
                                                                <Check className="w-4 h-4 text-white" />
                                                            )}
                                                        </button>
                                                    </div>
                                                )}
                                                <div className="relative group cursor-pointer">
                                                    {/* Side-by-Side Comparison Mode */}
                                                    {compareMode === 'side-by-side' && beforeImage ? (
                                                        <div className="relative w-full overflow-hidden rounded-lg bg-gray-900">
                                                            <div className="flex gap-0.5">
                                                                {/* Before */}
                                                                <div className="flex-1 relative overflow-hidden bg-gray-900 flex items-center justify-center">
                                                                    <img
                                                                        src={beforeImage}
                                                                        alt="Before"
                                                                        className="w-full h-auto object-contain"
                                                                    />
                                                                    <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded font-medium">
                                                                        {locale === 'vi' ? 'Ảnh gốc' : 'Original'}
                                                                    </div>
                                                                </div>
                                                                {/* After */}
                                                                <div className="flex-1 relative overflow-hidden bg-gray-900 flex items-center justify-center">
                                                                    <img
                                                                        src={image.url}
                                                                        alt="After"
                                                                        className="w-full h-auto object-contain"
                                                                    />
                                                                    <div className="absolute bottom-2 right-2 bg-brand-500 text-white text-xs px-2 py-1 rounded font-medium">
                                                                        {locale === 'vi' ? 'Đã chỉnh sửa' : 'Edited'}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : compareMode === 'slider' && beforeImage ? (
                                                        /* Draggable Slider Comparison Mode */
                                                        <div
                                                            className="relative w-full overflow-hidden rounded-lg select-none bg-gray-900"
                                                            style={{ aspectRatio: 'auto' }}
                                                            onMouseDown={(e) => {
                                                                const rect = e.currentTarget.getBoundingClientRect();
                                                                const handleMove = (moveEvent: MouseEvent) => {
                                                                    const x = moveEvent.clientX - rect.left;
                                                                    const newPos = Math.max(0, Math.min(100, (x / rect.width) * 100));
                                                                    setSliderPositions(prev => ({ ...prev, [index]: newPos }));
                                                                };
                                                                const handleUp = () => {
                                                                    document.removeEventListener('mousemove', handleMove);
                                                                    document.removeEventListener('mouseup', handleUp);
                                                                };
                                                                document.addEventListener('mousemove', handleMove);
                                                                document.addEventListener('mouseup', handleUp);
                                                            }}
                                                            onTouchStart={(e) => {
                                                                const rect = e.currentTarget.getBoundingClientRect();
                                                                const handleMove = (moveEvent: TouchEvent) => {
                                                                    const x = moveEvent.touches[0].clientX - rect.left;
                                                                    const newPos = Math.max(0, Math.min(100, (x / rect.width) * 100));
                                                                    setSliderPositions(prev => ({ ...prev, [index]: newPos }));
                                                                };
                                                                const handleEnd = () => {
                                                                    document.removeEventListener('touchmove', handleMove);
                                                                    document.removeEventListener('touchend', handleEnd);
                                                                };
                                                                document.addEventListener('touchmove', handleMove);
                                                                document.addEventListener('touchend', handleEnd);
                                                            }}
                                                        >
                                                            {/* Before Image (Full) */}
                                                            <img
                                                                src={beforeImage}
                                                                alt="Before"
                                                                className="w-full h-auto pointer-events-none"
                                                                draggable={false}
                                                            />
                                                            {/* After Image with clip */}
                                                            <div
                                                                className="absolute inset-0 overflow-hidden pointer-events-none"
                                                                style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
                                                            >
                                                                <img
                                                                    src={image.url}
                                                                    alt="After"
                                                                    className="w-full h-auto"
                                                                    draggable={false}
                                                                />
                                                            </div>
                                                            {/* Draggable Divider Line */}
                                                            <div
                                                                className="absolute inset-y-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-10 cursor-ew-resize"
                                                                style={{ left: `${sliderPos}%`, transform: 'translateX(-50%)' }}
                                                            >
                                                                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white rounded-full p-2 shadow-lg cursor-ew-resize">
                                                                    <ArrowLeftRight className="w-4 h-4 text-gray-700" />
                                                                </div>
                                                            </div>
                                                            {/* Labels */}
                                                            <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded font-medium pointer-events-none">
                                                                Ảnh gốc
                                                            </div>
                                                            <div className="absolute bottom-2 right-2 bg-brand-500 text-white text-xs px-2 py-1 rounded font-medium pointer-events-none">
                                                                Đã chỉnh sửa
                                                            </div>
                                                            {/* Slider percentage indicator */}
                                                            <div className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-black/70 text-white text-xs px-2 py-1 rounded pointer-events-none">
                                                                {Math.round(sliderPos)}% | {Math.round(100 - sliderPos)}%
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        /* Normal Result View */
                                                        <div className="relative w-full overflow-hidden rounded-xl bg-gray-900 shadow-lg">
                                                            <img
                                                                src={image.url}
                                                                alt={`Result ${index + 1}`}
                                                                className="w-full h-auto"
                                                            />
                                                            {/* Image number badge */}
                                                            {resultImages.length > 1 && (
                                                                <div className="absolute top-3 right-3 px-2.5 py-1 bg-black/60 backdrop-blur-sm rounded-lg text-white text-xs font-semibold">
                                                                    #{index + 1}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                    {/* Hover Actions - Only show when compareMode is 'off' */}
                                                    {compareMode === 'off' && (
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-end justify-center pb-6 gap-3 pointer-events-none rounded-xl">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    if (!image.isSaved) {
                                                                        handleSaveToHistory(image.url, index);
                                                                    }
                                                                }}
                                                                disabled={image.isSaved || savingIndex === index}
                                                                className={`p-3.5 rounded-xl pointer-events-auto z-20 transition-all duration-200 shadow-lg hover:scale-110 ${image.isSaved
                                                                    ? 'bg-emerald-500 text-white cursor-default'
                                                                    : 'bg-white/95 backdrop-blur-sm text-gray-900 hover:bg-white'
                                                                    }`}
                                                                title={image.isSaved ? t('image.saved') : t('image.saveToHistory')}
                                                            >
                                                                {savingIndex === index ? (
                                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                                ) : (
                                                                    <Save className="w-5 h-5" />
                                                                )}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    handleDownload(image.url, index);
                                                                }}
                                                                className="p-3.5 bg-white/95 backdrop-blur-sm rounded-xl text-gray-900 hover:bg-white pointer-events-auto z-20 transition-all duration-200 shadow-lg hover:scale-110"
                                                                title={t('common.download')}
                                                            >
                                                                <Download className="w-5 h-5" />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Selection button for batch mode - only show when multiple images */}
                                            {resultImages.length > 1 && editMode === 'batch' && (
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                            handleToggleResultSelection(index);
                                                        }}
                                                        className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 ${isSelected
                                                            ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-500/30'
                                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-md'
                                                            }`}
                                                    >
                                                        {isSelected ? (
                                                            <>
                                                                <Check className="w-4 h-4" />
                                                                <span>{t('generativeFill.selected') || 'Selected'}</span>
                                                            </>
                                                        ) : (
                                                            <span>{t('generativeFill.clickToSelect') || 'Click to select'}</span>
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Processing Backdrop */}
            <Backdrop
                sx={{
                    color: 'primary.main',
                    zIndex: 2147483647,
                    backdropFilter: 'blur(8px)',
                    backgroundColor: 'rgba(0, 0, 0, 0.7)'
                }}
                open={isProcessing}
            >
                <Box sx={{
                    position: 'relative',
                    display: 'inline-flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 3,
                    p: 4,
                    borderRadius: 4,
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 255, 255, 0.2)'
                }}>
                    <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                        <CircularProgress
                            variant="determinate"
                            value={processingProgress}
                            size={100}
                            thickness={3}
                            sx={{
                                color: '#10b981',
                                filter: 'drop-shadow(0 0 10px rgba(16, 185, 129, 0.5))'
                            }}
                        />
                        {/* Background circle */}
                        <CircularProgress
                            variant="determinate"
                            value={100}
                            size={100}
                            thickness={3}
                            sx={{
                                color: 'rgba(255, 255, 255, 0.1)',
                                position: 'absolute',
                                left: 0,
                            }}
                        />
                        <Box
                            sx={{
                                top: 0,
                                left: 0,
                                bottom: 0,
                                right: 0,
                                position: 'absolute',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexDirection: 'column',
                            }}
                        >
                            <Typography variant="h4" component="div" color="white" fontWeight="bold">
                                {Math.round(processingProgress)}%
                            </Typography>
                        </Box>
                    </Box>
                    <Typography variant="body1" color="white" fontWeight="medium" sx={{ opacity: 0.9 }}>
                        {t('generativeFill.processing')}
                    </Typography>
                    <Typography variant="caption" color="white" sx={{ opacity: 0.7 }}>
                        {locale === 'vi' ? 'Vui lòng đợi trong giây lát...' : 'Please wait a moment...'}
                    </Typography>
                </Box>
            </Backdrop>

            {/* Full-Screen Image Modal */}
            <Dialog
                open={fullScreenImageIndex !== null}
                onClose={() => {
                    setFullScreenImageIndex(null);
                    setShowOriginalInFullScreen(false);
                }}
                maxWidth={false}
                fullWidth
                PaperProps={{
                    sx: {
                        maxWidth: '100vw',
                        maxHeight: '100vh',
                        m: 0,
                        bgcolor: 'rgba(0, 0, 0, 0.98)',
                        backdropFilter: 'blur(20px)',
                    },
                }}
            >
                <DialogContent
                    sx={{
                        p: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: '100vh',
                        position: 'relative',
                    }}
                >
                    {fullScreenImageIndex !== null && (
                        <>
                            {/* Close Button */}
                            <IconButton
                                onClick={() => {
                                    setFullScreenImageIndex(null);
                                    setShowOriginalInFullScreen(false);
                                }}
                                sx={{
                                    position: 'absolute',
                                    top: 20,
                                    right: 20,
                                    zIndex: 10,
                                    bgcolor: 'rgba(255, 255, 255, 0.1)',
                                    backdropFilter: 'blur(10px)',
                                    color: 'white',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    width: 48,
                                    height: 48,
                                    '&:hover': {
                                        bgcolor: 'rgba(255, 255, 255, 0.2)',
                                        transform: 'scale(1.1)',
                                    },
                                    transition: 'all 0.2s ease',
                                }}
                            >
                                <X className="w-6 h-6" />
                            </IconButton>

                            {/* Image counter badge */}
                            <Box
                                sx={{
                                    position: 'absolute',
                                    top: 20,
                                    left: 20,
                                    zIndex: 10,
                                    bgcolor: 'rgba(255, 255, 255, 0.1)',
                                    backdropFilter: 'blur(10px)',
                                    color: 'white',
                                    px: 2.5,
                                    py: 1,
                                    borderRadius: 2,
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    fontWeight: 600,
                                    fontSize: '0.875rem',
                                }}
                            >
                                {fullScreenImageIndex + 1} / {originalImages.length}
                            </Box>

                            {/* Image Display */}
                            <Box
                                sx={{
                                    width: '100%',
                                    height: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    p: 4,
                                }}
                            >
                                <Box
                                    sx={{
                                        position: 'relative',
                                        borderRadius: 3,
                                        overflow: 'hidden',
                                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                                    }}
                                >
                                    <img
                                        src={
                                            showOriginalInFullScreen && originalImagesBackup[fullScreenImageIndex]
                                                ? originalImagesBackup[fullScreenImageIndex]
                                                : originalImages[fullScreenImageIndex] || ''
                                        }
                                        alt={`Full screen image ${fullScreenImageIndex + 1}`}
                                        style={{
                                            maxWidth: '100%',
                                            maxHeight: '85vh',
                                            objectFit: 'contain',
                                        }}
                                    />
                                    {/* Image status badge */}
                                    <Box
                                        sx={{
                                            position: 'absolute',
                                            bottom: 16,
                                            left: 16,
                                            bgcolor: showOriginalInFullScreen ? 'rgba(0, 0, 0, 0.7)' : 'rgba(16, 185, 129, 0.9)',
                                            backdropFilter: 'blur(10px)',
                                            color: 'white',
                                            px: 2,
                                            py: 0.75,
                                            borderRadius: 1.5,
                                            fontWeight: 600,
                                            fontSize: '0.75rem',
                                        }}
                                    >
                                        {showOriginalInFullScreen
                                            ? (locale === 'vi' ? 'Ảnh gốc' : 'Original')
                                            : editedImages.has(fullScreenImageIndex)
                                                ? (locale === 'vi' ? 'Đã chỉnh sửa' : 'Edited')
                                                : (locale === 'vi' ? 'Ảnh gốc' : 'Original')
                                        }
                                    </Box>
                                </Box>
                            </Box>

                            {/* Toggle Button - Only show if image has been edited */}
                            {editedImages.has(fullScreenImageIndex) && (
                                <Box
                                    sx={{
                                        position: 'absolute',
                                        bottom: 32,
                                        left: '50%',
                                        transform: 'translateX(-50%)',
                                        zIndex: 10,
                                    }}
                                >
                                    <button
                                        onClick={() => setShowOriginalInFullScreen(!showOriginalInFullScreen)}
                                        className="px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-semibold transition-all duration-300 backdrop-blur-xl border border-white/20 flex items-center gap-3 shadow-2xl hover:scale-105"
                                    >
                                        {showOriginalInFullScreen ? (
                                            <>
                                                <EyeOff className="w-5 h-5" />
                                                <span>{locale === 'vi' ? 'Xem ảnh đã chỉnh sửa' : 'View edited image'}</span>
                                            </>
                                        ) : (
                                            <>
                                                <Eye className="w-5 h-5" />
                                                <span>{locale === 'vi' ? 'Xem ảnh gốc' : 'View original image'}</span>
                                            </>
                                        )}
                                    </button>
                                </Box>
                            )}
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
