/**
 * ID Photo Edit Options Component
 * Component cho phần chỉnh sửa ảnh thẻ với options trang phục
 */

'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { ChevronUp, ChevronDown, Upload, X, Check, Loader2 } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';
import toast from 'react-hot-toast';
import { aiService, QuickAction } from '@/services/ai.service';

interface OutfitOption {
    id: string;
    labelVi: string;
    labelEn: string;
}

// Định nghĩa các options trang phục cho ID Photo Edit
const ID_PHOTO_OUTFIT_OPTIONS: OutfitOption[] = [
    {
        id: 'white-shirt',
        labelVi: 'Áo sơ mi trắng',
        labelEn: 'White shirt',
    },
    {
        id: 'light-blue-shirt',
        labelVi: 'Áo sơ mi xanh nhạt',
        labelEn: 'Light blue shirt',
    },
    {
        id: 'black-shirt',
        labelVi: 'Áo sơ mi đen',
        labelEn: 'Black shirt',
    },
    {
        id: 'polo-shirt',
        labelVi: 'Áo polo',
        labelEn: 'Polo shirt',
    },
    {
        id: 'women-blouse',
        labelVi: 'Áo blouse nữ',
        labelEn: "Women's blouse",
    },
    {
        id: 'bow-neck-blouse',
        labelVi: 'Áo blouse cổ nơ',
        labelEn: 'Bow-neck blouse',
    },
    {
        id: 'office-vest',
        labelVi: 'Vest công sở',
        labelEn: 'Office vest',
    },
    {
        id: 'black-vest',
        labelVi: 'Vest đen',
        labelEn: 'Black vest',
    },
    {
        id: 'navy-vest',
        labelVi: 'Vest xanh navy',
        labelEn: 'Navy vest',
    },
    {
        id: 'charcoal-vest',
        labelVi: 'Vest xám than',
        labelEn: 'Charcoal vest',
    },
    {
        id: 'tie-vest',
        labelVi: 'Vest cà vạt',
        labelEn: 'Tie vest',
    },
    {
        id: 'light-grey-vest',
        labelVi: 'Vest ghi sáng',
        labelEn: 'Light grey vest',
    },
    {
        id: 'white-ao-dai',
        labelVi: 'Áo dài trắng',
        labelEn: 'White Ao Dai',
    },
    {
        id: 'blue-ao-dai',
        labelVi: 'Áo dài xanh',
        labelEn: 'Blue Ao Dai',
    },
    {
        id: 'green-ao-dai',
        labelVi: 'Áo dài xanh lá',
        labelEn: 'Green Ao Dai',
    },
    {
        id: 'women-vest',
        labelVi: 'Vest nữ',
        labelEn: "Women's vest",
    },
    {
        id: 'tailored-women-vest',
        labelVi: 'Vest nữ may đo',
        labelEn: 'Tailored women\'s vest',
    },
    {
        id: 'keep-original',
        labelVi: 'Giữ nguyên',
        labelEn: 'Keep original',
    },
];

interface DetailOption {
    id: string;
    labelVi: string;
    labelEn: string;
}

// Định nghĩa các options kiểu tóc
const HAIRSTYLE_OPTIONS = [
    {
        id: 'keep-original-hair',
        labelVi: 'Giữ tóc gốc',
        labelEn: 'Keep original hair',
    },
    {
        id: 'automatic',
        labelVi: 'Tự động',
        labelEn: 'Automatic',
    },
    {
        id: 'hair-over-shoulders',
        labelVi: 'Thả trước vai',
        labelEn: 'Hair over shoulders',
    },
    {
        id: 'hair-behind-shoulders',
        labelVi: 'Để sau vai',
        labelEn: 'Hair behind shoulders',
    },
    {
        id: 'ponytail',
        labelVi: 'Đuôi ngựa',
        labelEn: 'Ponytail',
    },
    {
        id: 'long-smooth',
        labelVi: 'Dài suôn mượt',
        labelEn: 'Long smooth hair',
    },
    {
        id: 'slicked-back',
        labelVi: 'Vuốt ngược',
        labelEn: 'Slicked back',
    },
    {
        id: 'neat-male',
        labelVi: 'Gọn gàng (Nam)',
        labelEn: 'Neat (Male)',
    },
    {
        id: 'tied-ears-exposed',
        labelVi: 'Buộc hở tai',
        labelEn: 'Tied, ears exposed',
    },
    {
        id: 'loose-waves',
        labelVi: 'Xoăn sóng lơi',
        labelEn: 'Loose waves',
    },
    {
        id: 'straight-smooth',
        labelVi: 'Thẳng mượt',
        labelEn: 'Straight smooth',
    },
    {
        id: 'low-bun',
        labelVi: 'Búi thấp',
        labelEn: 'Low bun',
    },
    {
        id: 'cover-bangs',
        labelVi: 'Che mái',
        labelEn: 'Cover bangs',
    },
    {
        id: 'thicken-hair',
        labelVi: 'Làm dày tóc',
        labelEn: 'Thicken hair',
    },
];

// Định nghĩa các options chỉnh sửa chi tiết
const DETAIL_EDITING_OPTIONS: DetailOption[] = [
    {
        id: 'keep-hairstyle',
        labelVi: 'Giữ nguyên kiểu tóc',
        labelEn: 'Keep original hairstyle',
    },
    {
        id: 'keep-face',
        labelVi: 'Giữ nguyên mặt',
        labelEn: 'Keep original face',
    },
    {
        id: 'keep-face-details',
        labelVi: 'Giữ chi tiết mặt (nốt ruồi...)',
        labelEn: 'Keep face details (moles...)',
    },
    {
        id: 'smooth-skin',
        labelVi: 'Làm mịn da',
        labelEn: 'Smooth skin',
    },
    {
        id: 'slight-smile',
        labelVi: 'Cười mỉm nhẹ',
        labelEn: 'Slight smile',
    },
];

interface IDPhotoEditOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
    referenceImage?: string | null;
    onReferenceImageChange?: (image: string | null) => void;
    additionalParams?: {
        hairstyleOption?: string;
        backgroundColor?: string;
        detailOptions?: string[];
        otherRequests?: string;
    };
    onAdditionalParamsChange?: (params: {
        hairstyleOption?: string;
        backgroundColor?: string;
        detailOptions?: string[];
        otherRequests?: string;
    }) => void;
}

export default function IDPhotoEditOptions({
    prompt,
    onPromptChange,
    referenceImage: externalReferenceImage,
    onReferenceImageChange,
    additionalParams: externalAdditionalParams,
    onAdditionalParamsChange,
}: IDPhotoEditOptionsProps) {
    const locale = useLocale();
    const [isTextExpanded, setIsTextExpanded] = useState(true);
    const [isOutfitExpanded, setIsOutfitExpanded] = useState(true);
    const [isHairstyleExpanded, setIsHairstyleExpanded] = useState(true);
    const [isBackgroundColorExpanded, setIsBackgroundColorExpanded] = useState(true);
    const [isDetailEditingExpanded, setIsDetailEditingExpanded] = useState(true);
    const [isOtherRequestsExpanded, setIsOtherRequestsExpanded] = useState(true);
    const [selectedOutfit, setSelectedOutfit] = useState<string | null>('white-shirt');
    const [selectedHairstyle, setSelectedHairstyle] = useState<string>('automatic');
    const [selectedBackgroundColor, setSelectedBackgroundColor] = useState<string>('white');
    const [selectedDetailOptions, setSelectedDetailOptions] = useState<Set<string>>(
        new Set(['keep-hairstyle', 'keep-face', 'keep-face-details', 'smooth-skin'])
    );

    // Internal state for reference image if not controlled
    const [internalReferenceImage, setInternalReferenceImage] = useState<string | null>(null);

    // Internal state for additional params if not controlled
    const [internalAdditionalParams, setInternalAdditionalParams] = useState<{
        hairstyleOption?: string;
        backgroundColor?: string;
        detailOptions?: string[];
        otherRequests?: string;
    }>({});

    // State for other requests
    const [otherRequests, setOtherRequests] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // Use controlled or uncontrolled state
    const referenceImage = externalReferenceImage !== undefined ? externalReferenceImage : internalReferenceImage;
    const additionalParams = externalAdditionalParams !== undefined ? externalAdditionalParams : internalAdditionalParams;

    const fileInputRef = useRef<HTMLInputElement>(null);
    const hairstyleDropdownRef = useRef<HTMLDivElement>(null);
    const [showHairstyleDropdown, setShowHairstyleDropdown] = useState(false);

    // State for dynamic quick actions
    const [quickActionsByComponent, setQuickActionsByComponent] = useState<Record<string, QuickAction[]>>({
        outfit: [],
        hairstyle: [],
        'background-color': [],
        'detail-editing': [],
    });
    const [loadingActions, setLoadingActions] = useState(true);

    // Fetch quick actions for each component
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);

                const components = ['outfit', 'hairstyle', 'background-color', 'detail-editing'];
                const results = await Promise.allSettled(
                    components.map(component =>
                        aiService.getQuickActions({ category: 'idPhotoEdit', component })
                    )
                );

                const newActions: Record<string, QuickAction[]> = {
                    outfit: [],
                    hairstyle: [],
                    'background-color': [],
                    'detail-editing': [],
                };

                results.forEach((result, index) => {
                    if (result.status === 'fulfilled' && result.value?.data?.data) {
                        const actions = Array.isArray(result.value.data.data) ? result.value.data.data : [];
                        newActions[components[index]] = actions;
                    }
                });

                setQuickActionsByComponent(newActions);
            } catch (error) {
                console.error('Error loading quick actions:', error);
            } finally {
                setLoadingActions(false);
            }
        };

        loadQuickActions();
    }, []);

    // Build options from quick actions with fallback
    const outfitOptions = useMemo(() => {
        if (quickActionsByComponent.outfit.length > 0) {
            return quickActionsByComponent.outfit.map(action => ({
                id: action.id,
                labelVi: action.labelVi,
                labelEn: action.labelEn,
            }));
        }
        return ID_PHOTO_OUTFIT_OPTIONS;
    }, [quickActionsByComponent.outfit]);

    const hairstyleOptions = useMemo(() => {
        if (quickActionsByComponent.hairstyle.length > 0) {
            return quickActionsByComponent.hairstyle.map(action => ({
                id: action.id,
                labelVi: action.labelVi,
                labelEn: action.labelEn,
            }));
        }
        return HAIRSTYLE_OPTIONS;
    }, [quickActionsByComponent.hairstyle]);

    const backgroundColorOptions = useMemo(() => {
        if (quickActionsByComponent['background-color'].length > 0) {
            return quickActionsByComponent['background-color'].map(action => ({
                id: action.id,
                labelVi: action.labelVi,
                labelEn: action.labelEn,
            }));
        }
        // Fallback to hardcoded options
        return [
            { id: 'white', labelVi: 'Trắng', labelEn: 'White' },
            { id: 'blue', labelVi: 'Xanh', labelEn: 'Blue' },
            { id: 'gray', labelVi: 'Ghi', labelEn: 'Gray' },
            { id: 'keep-original', labelVi: 'Giữ nguyên', labelEn: 'Keep original' },
        ];
    }, [quickActionsByComponent['background-color']]);

    const detailEditingOptions = useMemo(() => {
        if (quickActionsByComponent['detail-editing'].length > 0) {
            return quickActionsByComponent['detail-editing'].map(action => ({
                id: action.id,
                labelVi: action.labelVi,
                labelEn: action.labelEn,
            }));
        }
        return DETAIL_EDITING_OPTIONS;
    }, [quickActionsByComponent['detail-editing']]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                hairstyleDropdownRef.current &&
                !hairstyleDropdownRef.current.contains(event.target as Node)
            ) {
                setShowHairstyleDropdown(false);
            }
        };

        if (showHairstyleDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showHairstyleDropdown]);

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Build comprehensive prompt from all selections
    const buildPromptFromSelections = () => {
        const promptParts: string[] = [];

        // Add outfit if selected
        if (selectedOutfit && selectedOutfit !== 'keep-original') {
            const outfit = outfitOptions.find(opt => opt.id === selectedOutfit);
            if (outfit) {
                promptParts.push(getLabel(outfit.labelVi, outfit.labelEn));
            }
        }

        // Add hairstyle if not automatic
        if (selectedHairstyle && selectedHairstyle !== 'automatic' && selectedHairstyle !== 'keep-original-hair') {
            const hairstyle = hairstyleOptions.find(opt => opt.id === selectedHairstyle);
            if (hairstyle) {
                promptParts.push(`${getLabel('Kiểu tóc: ', 'Hairstyle: ')}${getLabel(hairstyle.labelVi, hairstyle.labelEn)}`);
            }
        }

        // Add background color if not keep-original
        if (selectedBackgroundColor && selectedBackgroundColor !== 'keep-original') {
            const bgColor = backgroundColorOptions.find(opt => opt.id === selectedBackgroundColor);
            if (bgColor) {
                promptParts.push(`${getLabel('Màu nền: ', 'Background color: ')}${getLabel(bgColor.labelVi, bgColor.labelEn)}`);
            }
        }

        // Add detail options
        if (selectedDetailOptions.size > 0) {
            const detailTexts = Array.from(selectedDetailOptions)
                .map(optionId => {
                    const option = detailEditingOptions.find(opt => opt.id === optionId);
                    return option ? getLabel(option.labelVi, option.labelEn) : null;
                })
                .filter((text): text is string => text !== null);

            if (detailTexts.length > 0) {
                promptParts.push(`${getLabel('Chi tiết: ', 'Details: ')}${detailTexts.join(', ')}`);
            }
        }

        // Add other requests if exists
        if (otherRequests.trim()) {
            promptParts.push(`${getLabel('Yêu cầu khác: ', 'Other requests: ')}${otherRequests}`);
        }

        return promptParts.join('. ');
    };

    // Update prompt whenever selections change
    useEffect(() => {
        const newPrompt = buildPromptFromSelections();
        // Only update if the built prompt is different from current prompt
        // This prevents unnecessary updates and conflicts with manual edits
        if (newPrompt.trim() !== prompt.trim()) {
            onPromptChange(newPrompt);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedOutfit, selectedHairstyle, selectedBackgroundColor, selectedDetailOptions, otherRequests, locale]);

    // Initialize default values on mount
    useEffect(() => {
        // Initialize hairstyle option if not set
        if (!additionalParams.hairstyleOption) {
            const newParams = {
                ...additionalParams,
                hairstyleOption: 'automatic',
            };
            if (onAdditionalParamsChange) {
                onAdditionalParamsChange(newParams);
            } else {
                setInternalAdditionalParams(newParams);
            }
        }
        // Initialize background color if not set
        if (!additionalParams.backgroundColor) {
            const newParams = {
                ...(additionalParams || {}),
                backgroundColor: 'white',
            };
            if (onAdditionalParamsChange) {
                onAdditionalParamsChange(newParams);
            } else {
                setInternalAdditionalParams(newParams);
            }
        }
    }, []); // Only run on mount

    // Handle outfit selection
    const handleOutfitSelect = (outfitId: string) => {
        if (outfitId === 'keep-original') {
            setSelectedOutfit('keep-original');
            return;
        }

        if (selectedOutfit === outfitId) {
            // Deselect if clicking the same option
            setSelectedOutfit(null);
        } else {
            setSelectedOutfit(outfitId);
        }
    };

    // Handle reference image upload with auto-analyze
    const handleReferenceImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error(getLabel('File không phải là hình ảnh', 'File is not an image'));
            return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            const base64 = e.target?.result as string;
            if (onReferenceImageChange) {
                onReferenceImageChange(base64);
            } else {
                setInternalReferenceImage(base64);
            }
            
            // Auto-analyze the shirt/outfit image for ID photo
            await analyzeIDPhotoOutfit(base64);
        };
        reader.readAsDataURL(file);

        // Reset input to allow re-selecting same file
        event.target.value = '';
    };

    // Auto-analyze outfit image for ID photo
    const analyzeIDPhotoOutfit = async (imageBase64: string) => {
        setIsAnalyzing(true);
        
        try {
            const analysisPrompt = getLabel(
                'Chỉ mô tả trang phục/áo trong ảnh, KHÔNG mô tả người. Mô tả ngắn gọn trong 1 câu: loại áo, màu sắc, kiểu cổ. Ví dụ: "áo sơ mi trắng cổ đức" hoặc "vest đen". Trả lời bằng tiếng Việt.',
                'Only describe the clothing/shirt in the image, DO NOT describe the person. Brief description in 1 sentence: type of shirt, color, collar style. Example: "white dress shirt with mandarin collar" or "black vest". Reply in English.'
            );

            const response = await aiService.analyzeImage({
                image: imageBase64,
                prompt: analysisPrompt,
            });

            const description = response.data?.description;

            if (description) {
                const cleanDescription = description.trim();
                // Update the other requests field with the outfit description
                setOtherRequests(prev => prev.trim() ? `${prev}, ${cleanDescription}` : cleanDescription);
                toast.success(getLabel('Đã tự động thêm mô tả áo', 'Shirt description auto-added'));
            }
        } catch (error) {
            console.error('ID photo outfit analysis error:', error);
            // Silent fail, user can still manually describe
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Handle hairstyle selection
    const handleHairstyleSelect = (hairstyleId: string) => {
        setSelectedHairstyle(hairstyleId);
        setShowHairstyleDropdown(false);

        const newParams = {
            ...additionalParams,
            hairstyleOption: hairstyleId,
        };

        if (onAdditionalParamsChange) {
            onAdditionalParamsChange(newParams);
        } else {
            setInternalAdditionalParams(newParams);
        }
    };

    // Handle background color selection
    const handleBackgroundColorSelect = (colorId: string) => {
        setSelectedBackgroundColor(colorId);

        const newParams = {
            ...additionalParams,
            backgroundColor: colorId,
        };

        if (onAdditionalParamsChange) {
            onAdditionalParamsChange(newParams);
        } else {
            setInternalAdditionalParams(newParams);
        }
    };

    // Handle detail option toggle
    const handleDetailOptionToggle = (optionId: string) => {
        const newSelectedOptions = new Set(selectedDetailOptions);

        if (newSelectedOptions.has(optionId)) {
            newSelectedOptions.delete(optionId);
        } else {
            newSelectedOptions.add(optionId);
        }

        setSelectedDetailOptions(newSelectedOptions);

        const newParams = {
            ...additionalParams,
            detailOptions: Array.from(newSelectedOptions),
        };

        if (onAdditionalParamsChange) {
            onAdditionalParamsChange(newParams);
        } else {
            setInternalAdditionalParams(newParams);
        }
    };

    // Handle other requests change
    const handleOtherRequestsChange = (value: string) => {
        setOtherRequests(value);

        const newParams = {
            ...additionalParams,
            otherRequests: value,
        };

        if (onAdditionalParamsChange) {
            onAdditionalParamsChange(newParams);
        } else {
            setInternalAdditionalParams(newParams);
        }
    };

    // Sync selected outfit with prompt when prompt changes externally
    useEffect(() => {
        if (!prompt.trim()) {
            return;
        }

        const promptLower = prompt.toLowerCase();
        let matchedOutfitId: string | null = null;

        for (const outfit of outfitOptions) {
            if (outfit.id === 'keep-original') continue;

            const labelVi = outfit.labelVi.toLowerCase();
            const labelEn = outfit.labelEn.toLowerCase();
            if (promptLower.includes(labelVi) || promptLower.includes(labelEn) ||
                labelVi.includes(promptLower) || labelEn.includes(promptLower)) {
                matchedOutfitId = outfit.id;
                break;
            }
        }

        if (matchedOutfitId && matchedOutfitId !== selectedOutfit) {
            setSelectedOutfit(matchedOutfitId);
        }
    }, [prompt, locale]);

    // Sync additional params when they change externally
    useEffect(() => {
        if (additionalParams?.hairstyleOption && additionalParams.hairstyleOption !== selectedHairstyle) {
            setSelectedHairstyle(additionalParams.hairstyleOption);
        } else if (!additionalParams?.hairstyleOption && selectedHairstyle !== 'automatic') {
            setSelectedHairstyle('automatic');
        }
        if (additionalParams?.backgroundColor && additionalParams.backgroundColor !== selectedBackgroundColor) {
            setSelectedBackgroundColor(additionalParams.backgroundColor);
        } else if (!additionalParams?.backgroundColor && selectedBackgroundColor !== 'white') {
            setSelectedBackgroundColor('white');
        }
        if (additionalParams?.detailOptions) {
            setSelectedDetailOptions(new Set(additionalParams.detailOptions));
        }
        if (additionalParams?.otherRequests !== undefined && additionalParams.otherRequests !== otherRequests) {
            setOtherRequests(additionalParams.otherRequests);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [additionalParams]);

    return (
        <div className="w-full space-y-4" style={{ overflow: 'visible' }}>
            {/* Mô tả (Description) Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsTextExpanded(!isTextExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Yêu cầu chỉnh sửa', 'Edit Request')}
                    </span>
                    {isTextExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isTextExpanded && (
                    <div className="p-4">
                        <div className="relative w-full">
                            <textarea
                                value={prompt}
                                onChange={(e) => onPromptChange(e.target.value)}
                                placeholder={getLabel('Nhập yêu cầu chỉnh sửa...', 'Enter edit request...')}
                                className="w-full px-4 py-3 pr-12 pb-10 bg-white text-gray-900 rounded-lg border-2 border-gray-400 focus:outline-none focus:border-red-500 placeholder-gray-400 resize-y min-h-[160px]"
                                rows={8}
                            />
                        <div className="absolute right-3 top-3 flex flex-col gap-2">
                            {prompt && (
                                <button
                                    onClick={() => onPromptChange('')}
                                    className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                            <VoiceInputButton
                                onTranscript={onPromptChange}
                                currentValue={prompt}
                                className=""
                            />
                        </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Outfit Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsOutfitExpanded(!isOutfitExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Trang phục', 'Outfit')}
                    </span>
                    {isOutfitExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isOutfitExpanded && (
                    <div className="p-4 space-y-3">
                        {/* Outfit Options Grid */}
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                <span className="ml-2 text-gray-400 text-sm">
                                    {getLabel('Đang tải...', 'Loading...')}
                                </span>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                {outfitOptions.map((outfit) => {
                                    const isSelected = selectedOutfit === outfit.id;
                                    return (
                                        <button
                                            key={outfit.id}
                                            onClick={() => handleOutfitSelect(outfit.id)}
                                            className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${isSelected
                                                ? 'bg-gray-800 text-white border-2 border-red-600'
                                                : 'bg-gray-800 text-white hover:bg-gray-700 border border-transparent'
                                                }`}
                                        >
                                            {getLabel(outfit.labelVi, outfit.labelEn)}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Upload Sample Outfit - Nằm trong phần Trang phục */}
                        <div className="pt-3 border-t border-gray-700">
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full px-3 py-2.5 rounded-lg text-sm font-medium bg-gray-800 text-white hover:bg-gray-700 transition-colors border-2 border-dashed border-gray-600 hover:border-gray-500"
                            >
                                {getLabel('Tải lên mẫu áo', 'Upload shirt sample')}
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleReferenceImageUpload}
                            />

                            {/* Reference Image Preview */}
                            {referenceImage && (
                                <div className="relative w-full h-32 rounded-lg overflow-hidden border border-gray-700 mt-3">
                                    <img
                                        src={referenceImage}
                                        alt="Sample outfit"
                                        className="w-full h-full object-cover"
                                    />
                                    <button
                                        onClick={() => {
                                            if (onReferenceImageChange) {
                                                onReferenceImageChange(null);
                                            } else {
                                                setInternalReferenceImage(null);
                                            }
                                            if (fileInputRef.current) {
                                                fileInputRef.current.value = '';
                                            }
                                        }}
                                        className="absolute top-2 right-2 p-1 bg-gray-900/80 rounded-full text-white hover:bg-gray-800 transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                    {isAnalyzing && (
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                            <div className="flex items-center gap-2 text-white">
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                <span className="text-sm">{getLabel('Đang phân tích...', 'Analyzing...')}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Hairstyle Section */}
            <div className="bg-gray-900 rounded-lg overflow-visible relative">
                <button
                    onClick={() => setIsHairstyleExpanded(!isHairstyleExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Kiểu tóc', 'Hairstyle')}
                    </span>
                    {isHairstyleExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isHairstyleExpanded && (
                    <div className="p-4 relative" style={{ zIndex: 1 }}>
                        <div className="relative" ref={hairstyleDropdownRef}>
                            <button
                                onClick={() => setShowHairstyleDropdown(!showHairstyleDropdown)}
                                className="w-full px-3 py-2.5 rounded-lg text-sm font-medium bg-gray-800 text-white hover:bg-gray-700 transition-colors text-left flex items-center justify-between"
                            >
                                <span>
                                    {getLabel(
                                        hairstyleOptions.find(opt => opt.id === selectedHairstyle)?.labelVi || 'Tự động',
                                        hairstyleOptions.find(opt => opt.id === selectedHairstyle)?.labelEn || 'Automatic'
                                    )}
                                </span>
                                {showHairstyleDropdown ? (
                                    <ChevronUp className="w-4 h-4" />
                                ) : (
                                    <ChevronDown className="w-4 h-4" />
                                )}
                            </button>

                            {showHairstyleDropdown && (
                                <div
                                    className="absolute z-[10000] w-full mt-2 bg-white rounded-lg border border-gray-300 shadow-2xl overflow-hidden max-h-60 overflow-y-auto"
                                    style={{ position: 'absolute', top: '100%', left: 0, right: 0 }}
                                >
                                    {loadingActions ? (
                                        <div className="flex items-center justify-center py-4">
                                            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                        </div>
                                    ) : hairstyleOptions.length > 0 ? (
                                        hairstyleOptions.map((option) => (
                                            <button
                                                key={option.id}
                                                onClick={() => handleHairstyleSelect(option.id)}
                                                className={`w-full px-3 py-2.5 text-sm font-medium text-left transition-colors first:rounded-t-lg last:rounded-b-lg ${selectedHairstyle === option.id
                                                    ? 'bg-blue-500 text-white'
                                                    : 'text-gray-900 hover:bg-gray-100'
                                                    }`}
                                            >
                                                {getLabel(option.labelVi, option.labelEn)}
                                            </button>
                                        ))
                                    ) : (
                                        <div className="text-center py-4 text-gray-400 text-sm">
                                            {getLabel('Chưa có tùy chọn nào', 'No options available')}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Background Color Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsBackgroundColorExpanded(!isBackgroundColorExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Màu nền', 'Background color')}
                    </span>
                    {isBackgroundColorExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isBackgroundColorExpanded && (
                    <div className="p-4 space-y-3">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                <span className="ml-2 text-gray-400 text-sm">
                                    {getLabel('Đang tải...', 'Loading...')}
                                </span>
                            </div>
                        ) : backgroundColorOptions.length > 0 ? (
                            <>
                                {/* First row: Colors */}
                                <div className="flex gap-4 flex-wrap">
                                    {backgroundColorOptions.map((color) => (
                                        <label key={color.id} className="flex items-center gap-3 cursor-pointer group">
                                            <div className={`relative w-5 h-5 border-2 rounded-full ${selectedBackgroundColor === color.id ? 'border-blue-500 bg-blue-500' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                                {selectedBackgroundColor === color.id && (
                                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full" />
                                                )}
                                            </div>
                                            <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                                {getLabel(color.labelVi, color.labelEn)}
                                            </span>
                                            <input
                                                type="radio"
                                                name="background-color"
                                                value={color.id}
                                                checked={selectedBackgroundColor === color.id}
                                                onChange={() => handleBackgroundColorSelect(color.id)}
                                                className="hidden"
                                            />
                                        </label>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-4 text-gray-400 text-sm">
                                {getLabel('Chưa có tùy chọn nào', 'No options available')}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Detailed Editing Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsDetailEditingExpanded(!isDetailEditingExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Chỉnh sửa chi tiết', 'Detailed editing')}
                    </span>
                    {isDetailEditingExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isDetailEditingExpanded && (
                    <div className="p-4 space-y-2">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                            </div>
                        ) : detailEditingOptions.length > 0 ? (
                            detailEditingOptions.map((option) => {
                                const isChecked = selectedDetailOptions.has(option.id);
                                return (
                                    <label
                                        key={option.id}
                                        className="flex items-center gap-3 cursor-pointer group"
                                    >
                                        <div
                                            className={`relative w-5 h-5 border-2 rounded flex items-center justify-center transition-colors ${isChecked
                                                ? 'bg-red-600 border-red-600'
                                                : 'bg-transparent border-gray-600 group-hover:border-gray-500'
                                                }`}
                                        >
                                            {isChecked && (
                                                <Check className="w-3 h-3 text-white" />
                                            )}
                                        </div>
                                        <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                            {getLabel(option.labelVi, option.labelEn)}
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => handleDetailOptionToggle(option.id)}
                                            className="hidden"
                                        />
                                    </label>
                                );
                            })
                        ) : (
                            <div className="text-center py-4 text-gray-400 text-sm">
                                {getLabel('Chưa có tùy chọn nào', 'No options available')}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Other Requests Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsOtherRequestsExpanded(!isOtherRequestsExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Yêu cầu khác (Tự động điền khi tải áo)', 'Other requests (Auto-filled when uploading shirt)')}
                    </span>
                    {isOtherRequestsExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isOtherRequestsExpanded && (
                    <div className="p-4">
                        <div className="relative w-full">
                            <textarea
                                value={otherRequests}
                                onChange={(e) => handleOtherRequestsChange(e.target.value)}
                                placeholder={getLabel('VD: đeo kính gọng mảnh, hoặc mô tả áo...', 'E.g.: wearing thin-rimmed glasses, or describing the shirt...')}
                                className="w-full px-4 py-3 pr-12 bg-white text-gray-900 rounded-lg border-2 border-gray-400 focus:outline-none focus:border-red-500 placeholder-gray-400 resize-y min-h-[160px]"
                                rows={8}
                            />
                            <div className="absolute right-3 top-3 flex flex-col gap-2">
                                {otherRequests && (
                                    <button
                                        onClick={() => handleOtherRequestsChange('')}
                                        className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                )}
                                <VoiceInputButton
                                    onTranscript={(text) => handleOtherRequestsChange(text)}
                                    currentValue={otherRequests}
                                    className=""
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
