/**
 * Outfit Change Options Component
 * Component cho phần thay trang phục với text input và suggestions
 */

'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { X, ChevronUp, ChevronDown, Upload, Loader2 } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';
import toast from 'react-hot-toast';
import { aiService, QuickAction } from '@/services/ai.service';

interface CategoryOption {
    id: string;
    labelVi: string;
    labelEn: string;
    promptEn: string;
    promptVi: string;
}

interface Category {
    id: string;
    labelVi: string;
    labelEn: string;
    options: CategoryOption[];
}

// Định nghĩa categories và options cho Outfit Change
const OUTFIT_CATEGORIES: Category[] = [
    {
        id: 'colors',
        labelVi: 'MÀU SẮC',
        labelEn: 'COLORS',
        options: [
            {
                id: 'red',
                labelVi: 'Màu đỏ',
                labelEn: 'Red',
                promptEn: 'red',
                promptVi: 'màu đỏ',
            },
            {
                id: 'black',
                labelVi: 'Màu đen',
                labelEn: 'Black',
                promptEn: 'black',
                promptVi: 'màu đen',
            },
            {
                id: 'white',
                labelVi: 'Màu trắng',
                labelEn: 'White',
                promptEn: 'white',
                promptVi: 'màu trắng',
            },
            {
                id: 'blue',
                labelVi: 'Màu xanh dương',
                labelEn: 'Blue',
                promptEn: 'blue',
                promptVi: 'màu xanh dương',
            },
            {
                id: 'yellow',
                labelVi: 'Màu vàng',
                labelEn: 'Yellow',
                promptEn: 'yellow',
                promptVi: 'màu vàng',
            },
            {
                id: 'pink',
                labelVi: 'Hồng',
                labelEn: 'Pink',
                promptEn: 'pink',
                promptVi: 'hồng',
            },
            {
                id: 'green',
                labelVi: 'Màu xanh lá',
                labelEn: 'Green',
                promptEn: 'green',
                promptVi: 'màu xanh lá',
            },
            {
                id: 'purple',
                labelVi: 'Tím',
                labelEn: 'Purple',
                promptEn: 'purple',
                promptVi: 'tím',
            },
            {
                id: 'orange',
                labelVi: 'Cam',
                labelEn: 'Orange',
                promptEn: 'orange',
                promptVi: 'cam',
            },
            {
                id: 'gray',
                labelVi: 'Xám',
                labelEn: 'Gray',
                promptEn: 'gray',
                promptVi: 'xám',
            },
        ],
    },
    {
        id: 'style',
        labelVi: 'KIỂU DÁNG',
        labelEn: 'STYLE',
        options: [
            {
                id: 'casual',
                labelVi: 'Thường ngày',
                labelEn: 'Casual',
                promptEn: 'casual style',
                promptVi: 'phong cách thường ngày',
            },
            {
                id: 'formal',
                labelVi: 'Trang trọng',
                labelEn: 'Formal',
                promptEn: 'formal style',
                promptVi: 'phong cách trang trọng',
            },
            {
                id: 'elegant',
                labelVi: 'Thanh lịch',
                labelEn: 'Elegant',
                promptEn: 'elegant style',
                promptVi: 'phong cách thanh lịch',
            },
            {
                id: 'sporty',
                labelVi: 'Thể thao',
                labelEn: 'Sporty',
                promptEn: 'sporty style',
                promptVi: 'phong cách thể thao',
            },
            {
                id: 'vintage',
                labelVi: 'Cổ điển',
                labelEn: 'Vintage',
                promptEn: 'vintage style',
                promptVi: 'phong cách cổ điển',
            },
            {
                id: 'modern',
                labelVi: 'Hiện đại',
                labelEn: 'Modern',
                promptEn: 'modern style',
                promptVi: 'phong cách hiện đại',
            },
        ],
    },
    {
        id: 'material',
        labelVi: 'CHẤT LIỆU',
        labelEn: 'MATERIAL',
        options: [
            {
                id: 'cotton',
                labelVi: 'Cotton',
                labelEn: 'Cotton',
                promptEn: 'cotton fabric',
                promptVi: 'chất liệu cotton',
            },
            {
                id: 'silk',
                labelVi: 'Lụa',
                labelEn: 'Silk',
                promptEn: 'silk fabric',
                promptVi: 'chất liệu lụa',
            },
            {
                id: 'denim',
                labelVi: 'Denim',
                labelEn: 'Denim',
                promptEn: 'denim fabric',
                promptVi: 'chất liệu denim',
            },
            {
                id: 'leather',
                labelVi: 'Da',
                labelEn: 'Leather',
                promptEn: 'leather',
                promptVi: 'chất liệu da',
            },
            {
                id: 'wool',
                labelVi: 'Len',
                labelEn: 'Wool',
                promptEn: 'wool fabric',
                promptVi: 'chất liệu len',
            },
            {
                id: 'linen',
                labelVi: 'Vải lanh',
                labelEn: 'Linen',
                promptEn: 'linen fabric',
                promptVi: 'chất liệu vải lanh',
            },
        ],
    },
    {
        id: 'type',
        labelVi: 'LOẠI TRANG PHỤC',
        labelEn: 'OUTFIT TYPE',
        options: [
            {
                id: 'dress',
                labelVi: 'Váy',
                labelEn: 'Dress',
                promptEn: 'dress',
                promptVi: 'váy',
            },
            {
                id: 'suit',
                labelVi: 'Áo vest',
                labelEn: 'Suit',
                promptEn: 'suit',
                promptVi: 'áo vest',
            },
            {
                id: 'shirt',
                labelVi: 'Áo sơ mi',
                labelEn: 'Shirt',
                promptEn: 'shirt',
                promptVi: 'áo sơ mi',
            },
            {
                id: 't-shirt',
                labelVi: 'Áo thun',
                labelEn: 'T-shirt',
                promptEn: 't-shirt',
                promptVi: 'áo thun',
            },
            {
                id: 'jeans',
                labelVi: 'Quần jean',
                labelEn: 'Jeans',
                promptEn: 'jeans',
                promptVi: 'quần jean',
            },
            {
                id: 'skirt',
                labelVi: 'Chân váy',
                labelEn: 'Skirt',
                promptEn: 'skirt',
                promptVi: 'chân váy',
            },
        ],
    },
];

interface OutfitChangeOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
    referenceImage?: string | null;
    onReferenceImageChange?: (image: string | null) => void;
    shapeOption?: 'keep-original' | 'adjust-fit';
    onShapeOptionChange?: (option: 'keep-original' | 'adjust-fit') => void;
    category?: 'outfitChange'; // Category to fetch quick actions for
}

export default function OutfitChangeOptions({
    prompt,
    onPromptChange,
    referenceImage: externalReferenceImage,
    onReferenceImageChange,
    shapeOption: externalShapeOption,
    onShapeOptionChange,
    category = 'outfitChange', // Default to outfitChange for backward compatibility
}: OutfitChangeOptionsProps) {
    const locale = useLocale();
    const [isTextExpanded, setIsTextExpanded] = useState(true);
    const [isSuggestionsExpanded, setIsSuggestionsExpanded] = useState(true);
    const [isSampleImageExpanded, setIsSampleImageExpanded] = useState(true);
    const [isShapeOptionsExpanded, setIsShapeOptionsExpanded] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string>('colors');
    const [selectedOptions, setSelectedOptions] = useState<Map<string, string>>(new Map());

    // State for dynamic quick actions
    const [quickActionsByComponent, setQuickActionsByComponent] = useState<Record<string, QuickAction[]>>({
        colors: [],
        style: [],
        material: [],
        type: [],
    });
    const [loadingActions, setLoadingActions] = useState(true);

    // Internal state for reference image and shape option if not controlled
    const [internalReferenceImage, setInternalReferenceImage] = useState<string | null>(null);
    const [internalShapeOption, setInternalShapeOption] = useState<'keep-original' | 'adjust-fit'>('keep-original');
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // Use controlled or uncontrolled state
    const referenceImage = externalReferenceImage !== undefined ? externalReferenceImage : internalReferenceImage;
    const shapeOption = externalShapeOption !== undefined ? externalShapeOption : internalShapeOption;

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Fetch quick actions for each component
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);

                const components = ['colors', 'style', 'material', 'type'];
                const results = await Promise.allSettled(
                    components.map(component =>
                        aiService.getQuickActions({ category: category, component })
                    )
                );

                const newActions: Record<string, QuickAction[]> = {
                    colors: [],
                    style: [],
                    material: [],
                    type: [],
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
    }, [category]);

    // Build categories from quick actions
    const outfitCategories = useMemo(() => {
        const categories: Category[] = [];

        // Colors category
        if (quickActionsByComponent.colors.length > 0 || !loadingActions) {
            categories.push({
                id: 'colors',
                labelVi: 'MÀU SẮC',
                labelEn: 'COLORS',
                options: quickActionsByComponent.colors.length > 0
                    ? quickActionsByComponent.colors.map(action => ({
                        id: action.id,
                        labelVi: action.labelVi,
                        labelEn: action.labelEn,
                        promptVi: action.promptVi,
                        promptEn: action.promptEn,
                    }))
                    : OUTFIT_CATEGORIES.find(c => c.id === 'colors')?.options || [],
            });
        }

        // Style category
        if (quickActionsByComponent.style.length > 0 || !loadingActions) {
            categories.push({
                id: 'style',
                labelVi: 'KIỂU DÁNG',
                labelEn: 'STYLE',
                options: quickActionsByComponent.style.length > 0
                    ? quickActionsByComponent.style.map(action => ({
                        id: action.id,
                        labelVi: action.labelVi,
                        labelEn: action.labelEn,
                        promptVi: action.promptVi,
                        promptEn: action.promptEn,
                    }))
                    : OUTFIT_CATEGORIES.find(c => c.id === 'style')?.options || [],
            });
        }

        // Material category
        if (quickActionsByComponent.material.length > 0 || !loadingActions) {
            categories.push({
                id: 'material',
                labelVi: 'CHẤT LIỆU',
                labelEn: 'MATERIAL',
                options: quickActionsByComponent.material.length > 0
                    ? quickActionsByComponent.material.map(action => ({
                        id: action.id,
                        labelVi: action.labelVi,
                        labelEn: action.labelEn,
                        promptVi: action.promptVi,
                        promptEn: action.promptEn,
                    }))
                    : OUTFIT_CATEGORIES.find(c => c.id === 'material')?.options || [],
            });
        }

        // Type category
        if (quickActionsByComponent.type.length > 0 || !loadingActions) {
            categories.push({
                id: 'type',
                labelVi: 'LOẠI TRANG PHỤC',
                labelEn: 'OUTFIT TYPE',
                options: quickActionsByComponent.type.length > 0
                    ? quickActionsByComponent.type.map(action => ({
                        id: action.id,
                        labelVi: action.labelVi,
                        labelEn: action.labelEn,
                        promptVi: action.promptVi,
                        promptEn: action.promptEn,
                    }))
                    : OUTFIT_CATEGORIES.find(c => c.id === 'type')?.options || [],
            });
        }

        // If no categories yet, use fallback
        return categories.length > 0 ? categories : OUTFIT_CATEGORIES;
    }, [quickActionsByComponent, loadingActions]);

    // Update selected category if current one doesn't exist in loaded categories
    useEffect(() => {
        if (!loadingActions && outfitCategories.length > 0) {
            const categoryExists = outfitCategories.some(cat => cat.id === selectedCategory);
            if (!categoryExists) {
                setSelectedCategory(outfitCategories[0].id);
            }
        }
    }, [outfitCategories, loadingActions, selectedCategory]);

    // Get current category
    const currentCategory = useMemo(
        () => outfitCategories.find((cat) => cat.id === selectedCategory),
        [selectedCategory, outfitCategories]
    );

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Sync selectedOptions with current prompt when prompt changes externally
    useEffect(() => {
        if (!prompt.trim()) {
            setSelectedOptions(new Map());
            return;
        }

        const promptParts = prompt.split(',').map(p => p.trim()).filter(Boolean);
        const newSelectedOptions = new Map<string, string>();

        promptParts.forEach(part => {
            outfitCategories.forEach(category => {
                category.options.forEach(option => {
                    const optionText = locale === 'vi' ? option.promptVi : option.promptEn;
                    // Exact match or contains match
                    if (part.toLowerCase() === optionText.toLowerCase() ||
                        (optionText.length > 3 && part.toLowerCase().includes(optionText.toLowerCase()))) {
                        // Only set if not already set for this category (one option per category)
                        if (!newSelectedOptions.has(category.id)) {
                            newSelectedOptions.set(category.id, option.id);
                        }
                    }
                });
            });
        });

        setSelectedOptions(newSelectedOptions);
    }, [prompt, locale, outfitCategories]);

    // Handle clear prompt
    const handleClearPrompt = () => {
        setSelectedOptions(new Map());
        onPromptChange('');
    };

    // Handle option selection
    const handleOptionSelect = (categoryId: string, optionId: string, option: CategoryOption) => {
        const optionText = locale === 'vi' ? option.promptVi : option.promptEn;
        const currentParts = prompt.split(',').map(p => p.trim()).filter(Boolean);

        // Check if this option is already selected (in prompt)
        const isCurrentlyInPrompt = currentParts.some(part =>
            part.toLowerCase() === optionText.toLowerCase() ||
            (optionText.length > 3 && part.toLowerCase().includes(optionText.toLowerCase()))
        );

        if (isCurrentlyInPrompt) {
            // Deselect: remove this option from prompt
            const category = outfitCategories.find(c => c.id === categoryId);
            if (category) {
                // Remove all options from this category
                category.options.forEach(opt => {
                    const optText = locale === 'vi' ? opt.promptVi : opt.promptEn;
                    const filteredParts = currentParts.filter(part => {
                        return part.toLowerCase() !== optText.toLowerCase() &&
                            !(optText.length > 3 && part.toLowerCase().includes(optText.toLowerCase()));
                    });
                    currentParts.length = 0;
                    currentParts.push(...filteredParts);
                });
            }
            onPromptChange(currentParts.join(', '));
        } else {
            // Select: add or replace option from this category
            const category = outfitCategories.find(c => c.id === categoryId);
            if (category) {
                // Remove any existing option from the same category
                category.options.forEach(opt => {
                    const optText = locale === 'vi' ? opt.promptVi : opt.promptEn;
                    const filteredParts = currentParts.filter(part => {
                        return part.toLowerCase() !== optText.toLowerCase() &&
                            !(optText.length > 3 && part.toLowerCase().includes(optText.toLowerCase()));
                    });
                    currentParts.length = 0;
                    currentParts.push(...filteredParts);
                });
            }

            // Add the new option
            currentParts.push(optionText);
            onPromptChange(currentParts.join(', '));
        }
    };

    // Handle manual text change
    const handleTextChange = (text: string) => {
        onPromptChange(text);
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
            
            // Auto-analyze the outfit image
            await analyzeOutfitImage(base64);
        };
        reader.readAsDataURL(file);

        // Reset input to allow re-selecting same file
        event.target.value = '';
    };

    // Auto-analyze outfit image when uploaded
    const analyzeOutfitImage = async (imageBase64: string) => {
        setIsAnalyzing(true);
        
        try {
            const analysisPrompt = getLabel(
                'Chỉ mô tả trang phục trong ảnh, KHÔNG mô tả người. Mô tả ngắn gọn trong 1 câu: loại trang phục, màu sắc, kiểu dáng, chất liệu. Ví dụ: "áo sơ mi trắng cotton" hoặc "váy đen dáng xòe". Trả lời bằng tiếng Việt.',
                'Only describe the outfit in the image, DO NOT describe the person. Brief description in 1 sentence: type of clothing, color, style, material. Example: "white cotton dress shirt" or "black flared dress". Reply in English.'
            );

            const response = await aiService.analyzeImage({
                image: imageBase64,
                prompt: analysisPrompt,
            });

            const description = response.data?.description;

            if (description) {
                const cleanDescription = description.trim();
                const newPrompt = prompt.trim()
                    ? `${prompt}, ${cleanDescription}`
                    : cleanDescription;
                onPromptChange(newPrompt);
                toast.success(getLabel('Đã tự động thêm mô tả trang phục', 'Outfit description auto-added'));
            }
        } catch (error) {
            console.error('Outfit analysis error:', error);
            // Silent fail, user can still manually describe
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Handle remove reference image
    const handleRemoveReferenceImage = () => {
        if (onReferenceImageChange) {
            onReferenceImageChange(null);
        } else {
            setInternalReferenceImage(null);
        }
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Handle shape option change
    const handleShapeOptionChange = (option: 'keep-original' | 'adjust-fit') => {
        if (onShapeOptionChange) {
            onShapeOptionChange(option);
        } else {
            setInternalShapeOption(option);
        }
    };

    return (
        <div className="w-full space-y-4">
            {/* Text Description Section */}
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
                                onChange={(e) => handleTextChange(e.target.value)}
                                placeholder={getLabel('Nhập yêu cầu chỉnh sửa...', 'Enter edit request...')}
                                className="w-full px-4 py-3 pr-12 pb-10 bg-white text-gray-900 rounded-lg border-2 border-gray-400 focus:outline-none focus:border-red-500 placeholder-gray-400 resize-y min-h-[160px]"
                                rows={8}
                            />
                            <div className="absolute right-3 top-3 flex flex-col gap-2">
                                {prompt && (
                                    <button
                                        onClick={handleClearPrompt}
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

            {/* Suggestions Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsSuggestionsExpanded(!isSuggestionsExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Gợi ý', 'Suggestions')}
                    </span>
                    {isSuggestionsExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isSuggestionsExpanded && (
                    <div className="p-4 space-y-4">
                        {/* Category Buttons - Horizontal Scroll */}
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                <span className="ml-2 text-gray-400 text-sm">
                                    {getLabel('Đang tải...', 'Loading...')}
                                </span>
                            </div>
                        ) : (
                            <div className="flex gap-2 overflow-x-auto pb-2">
                                {outfitCategories.map((category) => {
                                    const isSelected = selectedCategory === category.id;
                                    return (
                                        <button
                                            key={category.id}
                                            onClick={() => setSelectedCategory(category.id)}
                                            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${isSelected
                                                ? 'bg-red-600 text-white'
                                                : 'bg-gray-800 text-white hover:bg-gray-700'
                                                }`}
                                        >
                                            {getLabel(category.labelVi, category.labelEn)}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Category Label */}
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                            </div>
                        ) : currentCategory && currentCategory.options.length > 0 ? (
                            <div>
                                <label className="block text-gray-400 text-xs font-medium mb-2 uppercase">
                                    {getLabel(currentCategory.labelVi, currentCategory.labelEn)}
                                </label>

                                {/* Options Grid */}
                                <div className="grid grid-cols-2 gap-2">
                                    {currentCategory.options.map((option) => {
                                        const isSelected = selectedOptions.get(selectedCategory) === option.id;
                                        return (
                                            <button
                                                key={option.id}
                                                onClick={() => handleOptionSelect(selectedCategory, option.id, option)}
                                                className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${isSelected
                                                    ? 'bg-red-600 text-white'
                                                    : 'bg-gray-800 text-white hover:bg-gray-700'
                                                    }`}
                                            >
                                                {getLabel(option.labelVi, option.labelEn)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-4 text-gray-400 text-sm">
                                {getLabel('Chưa có tùy chọn nào', 'No options available')}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Sample Image Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsSampleImageExpanded(!isSampleImageExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Ảnh mẫu trang phục (Kéo thả vào đây)', 'Clothing Sample Image (Drag and drop here)')}
                    </span>
                    {isSampleImageExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isSampleImageExpanded && (
                    <div className="p-4">
                        {referenceImage ? (
                            <div className="relative w-full h-40 rounded-lg overflow-hidden border border-gray-700">
                                <img
                                    src={referenceImage}
                                    alt="Sample outfit"
                                    className="w-full h-full object-cover"
                                />
                                <button
                                    onClick={handleRemoveReferenceImage}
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
                        ) : (
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full h-40 bg-gray-800 border-2 border-dashed border-gray-700 rounded-lg flex flex-col items-center justify-center text-white hover:bg-gray-750 transition-colors"
                            >
                                <Upload className="w-10 h-10 mb-3 text-gray-400" />
                                <span className="text-sm font-medium">
                                    {getLabel('Tải lên', 'Upload')}
                                </span>
                            </button>
                        )}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleReferenceImageUpload}
                        />
                    </div>
                )}
            </div>

            {/* Shape Options Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsShapeOptionsExpanded(!isShapeOptionsExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Tùy chọn Dáng', 'Shape Options')}
                    </span>
                    {isShapeOptionsExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isShapeOptionsExpanded && (
                    <div className="p-4 space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <div className={`relative w-5 h-5 border-2 rounded-full ${shapeOption === 'keep-original' ? 'border-blue-500 bg-blue-500' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                {shapeOption === 'keep-original' && (
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full" />
                                )}
                            </div>
                            <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                {getLabel('Giữ nguyên dáng gốc', 'Keep original shape')}
                            </span>
                            <input
                                type="radio"
                                name="shape-option"
                                value="keep-original"
                                checked={shapeOption === 'keep-original'}
                                onChange={() => handleShapeOptionChange('keep-original')}
                                className="hidden"
                            />
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <div className={`relative w-5 h-5 border-2 rounded-full ${shapeOption === 'adjust-fit' ? 'border-blue-500 bg-blue-500' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                {shapeOption === 'adjust-fit' && (
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full" />
                                )}
                            </div>
                            <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                {getLabel('Điều chỉnh cho phù hợp', 'Adjust to fit')}
                            </span>
                            <input
                                type="radio"
                                name="shape-option"
                                value="adjust-fit"
                                checked={shapeOption === 'adjust-fit'}
                                onChange={() => handleShapeOptionChange('adjust-fit')}
                                className="hidden"
                            />
                        </label>
                    </div>
                )}
            </div>
        </div>
    );
}
