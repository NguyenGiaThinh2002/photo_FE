/**
 * Hairstyle Change Options Component
 * Component cho phần thay đổi kiểu tóc với text input và suggestions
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

// Định nghĩa categories và options cho Hairstyle Change
const HAIRSTYLE_CATEGORIES: Category[] = [
    {
        id: 'hair-color',
        labelVi: 'MÀU TÓC',
        labelEn: 'HAIR COLOR',
        options: [
            {
                id: 'black',
                labelVi: 'Đen',
                labelEn: 'Black',
                promptEn: 'black hair',
                promptVi: 'tóc đen',
            },
            {
                id: 'chestnut-brown',
                labelVi: 'Nâu hạt dẻ',
                labelEn: 'Chestnut brown',
                promptEn: 'chestnut brown hair',
                promptVi: 'tóc nâu hạt dẻ',
            },
            {
                id: 'chocolate-brown',
                labelVi: 'Nâu chocolate',
                labelEn: 'Chocolate brown',
                promptEn: 'chocolate brown hair',
                promptVi: 'tóc nâu chocolate',
            },
            {
                id: 'blonde',
                labelVi: 'Vàng',
                labelEn: 'Blonde',
                promptEn: 'blonde hair',
                promptVi: 'tóc vàng',
            },
            {
                id: 'platinum',
                labelVi: 'Bạch kim',
                labelEn: 'Platinum',
                promptEn: 'platinum hair',
                promptVi: 'tóc bạch kim',
            },
            {
                id: 'wine-red',
                labelVi: 'Rượu vang',
                labelEn: 'Wine red',
                promptEn: 'wine red hair',
                promptVi: 'tóc rượu vang',
            },
            {
                id: 'smoky-gray',
                labelVi: 'Xám khói',
                labelEn: 'Smoky gray',
                promptEn: 'smoky gray hair',
                promptVi: 'tóc xám khói',
            },
            {
                id: 'moss-green',
                labelVi: 'Rêu',
                labelEn: 'Moss green',
                promptEn: 'moss green hair',
                promptVi: 'tóc rêu',
            },
        ],
    },
    {
        id: 'hair-style',
        labelVi: 'KIỂU TÓC',
        labelEn: 'HAIR STYLE',
        options: [
            {
                id: 'straight',
                labelVi: 'Thẳng',
                labelEn: 'Straight',
                promptEn: 'straight hair',
                promptVi: 'tóc thẳng',
            },
            {
                id: 'wavy',
                labelVi: 'Sóng',
                labelEn: 'Wavy',
                promptEn: 'wavy hair',
                promptVi: 'tóc sóng',
            },
            {
                id: 'curly',
                labelVi: 'Xoăn',
                labelEn: 'Curly',
                promptEn: 'curly hair',
                promptVi: 'tóc xoăn',
            },
            {
                id: 'loose-wavy',
                labelVi: 'Xoăn sóng lơi',
                labelEn: 'Loose wavy',
                promptEn: 'loose wavy hair',
                promptVi: 'tóc xoăn sóng lơi',
            },
            {
                id: 'short',
                labelVi: 'Ngắn',
                labelEn: 'Short',
                promptEn: 'short hair',
                promptVi: 'tóc ngắn',
            },
            {
                id: 'medium',
                labelVi: 'Trung bình',
                labelEn: 'Medium',
                promptEn: 'medium length hair',
                promptVi: 'tóc dài trung bình',
            },
            {
                id: 'long',
                labelVi: 'Dài',
                labelEn: 'Long',
                promptEn: 'long hair',
                promptVi: 'tóc dài',
            },
            {
                id: 'bob',
                labelVi: 'Bob',
                labelEn: 'Bob',
                promptEn: 'bob haircut',
                promptVi: 'kiểu tóc bob',
            },
            {
                id: 'pixie',
                labelVi: 'Pixie',
                labelEn: 'Pixie',
                promptEn: 'pixie cut',
                promptVi: 'kiểu tóc pixie',
            },
            {
                id: 'layered',
                labelVi: 'Lớp',
                labelEn: 'Layered',
                promptEn: 'layered hair',
                promptVi: 'tóc lớp',
            },
        ],
    },
];

// Định nghĩa suggestions cho Nam và Nữ
const MALE_HAIRSTYLE_SUGGESTIONS = [
    {
        id: 'side-part-slick',
        labelVi: 'Tóc side part vuốt bóng lịch lãm, kiểu cổ điển',
        labelEn: 'Slick side part hair, elegant, classic style',
        promptVi: 'tóc side part vuốt bóng lịch lãm, kiểu cổ điển',
        promptEn: 'slick side part hair, elegant, classic style',
    },
    {
        id: 'undercut-puffed',
        labelVi: 'Tóc Undercut vuốt phồng, tạo kiểu texture hiện đại',
        labelEn: 'Puffed Undercut hair, creating a modern textured style',
        promptVi: 'tóc Undercut vuốt phồng, tạo kiểu texture hiện đại',
        promptEn: 'puffed Undercut hair, creating a modern textured style',
    },
    {
        id: 'slick-back',
        labelVi: 'Tóc vuốt ngược (Slick back) nam tính và sang trọng',
        labelEn: 'Slick back hair, masculine and luxurious',
        promptVi: 'tóc vuốt ngược (Slick back) nam tính và sang trọng',
        promptEn: 'slick back hair, masculine and luxurious',
    },
    {
        id: 'quiff-modern',
        labelVi: 'Tóc Quiff hiện đại, phần mái vuốt bồng bềnh',
        labelEn: 'Modern Quiff hair, fluffy swept bangs',
        promptVi: 'tóc Quiff hiện đại, phần mái vuốt bồng bềnh',
        promptEn: 'modern Quiff hair, fluffy swept bangs',
    },
];

const FEMALE_HAIRSTYLE_SUGGESTIONS = [
    {
        id: 'wavy-loose',
        labelVi: 'Tóc sóng lơi tự nhiên, phong cách thời trang',
        labelEn: 'Loose wavy hair, natural and fashionable style',
        promptVi: 'tóc sóng lơi tự nhiên, phong cách thời trang',
        promptEn: 'loose wavy hair, natural and fashionable style',
    },
    {
        id: 'layered-bob',
        labelVi: 'Tóc bob lớp, thanh lịch và hiện đại',
        labelEn: 'Layered bob haircut, elegant and modern',
        promptVi: 'tóc bob lớp, thanh lịch và hiện đại',
        promptEn: 'layered bob haircut, elegant and modern',
    },
    {
        id: 'long-curly',
        labelVi: 'Tóc dài xoăn tự nhiên, quyến rũ',
        labelEn: 'Long curly hair, natural and charming',
        promptVi: 'tóc dài xoăn tự nhiên, quyến rũ',
        promptEn: 'long curly hair, natural and charming',
    },
    {
        id: 'pixie-short',
        labelVi: 'Tóc pixie ngắn, cá tính và năng động',
        labelEn: 'Short pixie cut, personality and dynamic',
        promptVi: 'tóc pixie ngắn, cá tính và năng động',
        promptEn: 'short pixie cut, personality and dynamic',
    },
];

interface HairstyleChangeOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
    referenceImage?: string | null;
    onReferenceImageChange?: (image: string | null) => void;
}

export default function HairstyleChangeOptions({
    prompt,
    onPromptChange,
    referenceImage: externalReferenceImage,
    onReferenceImageChange,
}: HairstyleChangeOptionsProps) {
    const locale = useLocale();
    const [isTextExpanded, setIsTextExpanded] = useState(true);
    const [isSampleImageExpanded, setIsSampleImageExpanded] = useState(true);
    const [isSuggestionsExpanded, setIsSuggestionsExpanded] = useState(true);
    const [isHairstyleSuggestionsExpanded, setIsHairstyleSuggestionsExpanded] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string>('hair-color');
    const [selectedGender, setSelectedGender] = useState<'male' | 'female'>('male');
    const [selectedOptions, setSelectedOptions] = useState<Map<string, string>>(new Map());

    // State for dynamic quick actions
    const [quickActionsByComponent, setQuickActionsByComponent] = useState<Record<string, QuickAction[]>>({
        'hair-color': [],
        'hair-style': [],
        'male-suggestions': [],
        'female-suggestions': [],
    });
    const [loadingActions, setLoadingActions] = useState(true);

    // Internal state for reference image if not controlled
    const [internalReferenceImage, setInternalReferenceImage] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // Use controlled or uncontrolled state
    const referenceImage = externalReferenceImage !== undefined ? externalReferenceImage : internalReferenceImage;

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Fetch quick actions for each component
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);

                const components = ['hair-color', 'hair-style', 'male-suggestions', 'female-suggestions'];
                const results = await Promise.allSettled(
                    components.map(component =>
                        aiService.getQuickActions({ category: 'hairstyleChange', component })
                    )
                );

                const newActions: Record<string, QuickAction[]> = {
                    'hair-color': [],
                    'hair-style': [],
                    'male-suggestions': [],
                    'female-suggestions': [],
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

    // Build categories from quick actions
    const hairstyleCategories = useMemo(() => {
        const categories: Category[] = [];

        // Hair Color category
        if (quickActionsByComponent['hair-color'].length > 0 || !loadingActions) {
            categories.push({
                id: 'hair-color',
                labelVi: 'MÀU TÓC',
                labelEn: 'HAIR COLOR',
                options: quickActionsByComponent['hair-color'].length > 0
                    ? quickActionsByComponent['hair-color'].map(action => ({
                        id: action.id,
                        labelVi: action.labelVi,
                        labelEn: action.labelEn,
                        promptVi: action.promptVi,
                        promptEn: action.promptEn,
                    }))
                    : HAIRSTYLE_CATEGORIES.find(c => c.id === 'hair-color')?.options || [],
            });
        }

        // Hair Style category
        if (quickActionsByComponent['hair-style'].length > 0 || !loadingActions) {
            categories.push({
                id: 'hair-style',
                labelVi: 'KIỂU TÓC',
                labelEn: 'HAIR STYLE',
                options: quickActionsByComponent['hair-style'].length > 0
                    ? quickActionsByComponent['hair-style'].map(action => ({
                        id: action.id,
                        labelVi: action.labelVi,
                        labelEn: action.labelEn,
                        promptVi: action.promptVi,
                        promptEn: action.promptEn,
                    }))
                    : HAIRSTYLE_CATEGORIES.find(c => c.id === 'hair-style')?.options || [],
            });
        }

        // If no categories yet, use fallback
        return categories.length > 0 ? categories : HAIRSTYLE_CATEGORIES;
    }, [quickActionsByComponent, loadingActions]);

    // Get current category
    const currentCategory = useMemo(
        () => hairstyleCategories.find((cat) => cat.id === selectedCategory),
        [selectedCategory, hairstyleCategories]
    );

    // Get suggestions based on gender
    const currentSuggestions = useMemo(() => {
        const componentKey = selectedGender === 'male' ? 'male-suggestions' : 'female-suggestions';
        const actions = quickActionsByComponent[componentKey];

        if (actions.length > 0) {
            return actions.map(action => ({
                id: action.id,
                labelVi: action.labelVi,
                labelEn: action.labelEn,
                promptVi: action.promptVi,
                promptEn: action.promptEn,
            }));
        }

        // Fallback to hardcoded
        return selectedGender === 'male' ? MALE_HAIRSTYLE_SUGGESTIONS : FEMALE_HAIRSTYLE_SUGGESTIONS;
    }, [selectedGender, quickActionsByComponent]);

    // Update selected category if current one doesn't exist in loaded categories
    useEffect(() => {
        if (!loadingActions && hairstyleCategories.length > 0) {
            const categoryExists = hairstyleCategories.some(cat => cat.id === selectedCategory);
            if (!categoryExists) {
                setSelectedCategory(hairstyleCategories[0].id);
            }
        }
    }, [hairstyleCategories, loadingActions, selectedCategory]);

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
            hairstyleCategories.forEach(category => {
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
    }, [prompt, locale, hairstyleCategories]);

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
            const category = hairstyleCategories.find(c => c.id === categoryId);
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
            const category = hairstyleCategories.find(c => c.id === categoryId);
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
            
            // Auto-analyze the hairstyle image
            await analyzeHairstyleImage(base64);
        };
        reader.readAsDataURL(file);

        // Reset input to allow re-selecting same file
        event.target.value = '';
    };

    // Auto-analyze hairstyle image when uploaded
    const analyzeHairstyleImage = async (imageBase64: string) => {
        setIsAnalyzing(true);
        
        try {
            const analysisPrompt = getLabel(
                'Chỉ mô tả kiểu tóc trong ảnh, KHÔNG mô tả người. Mô tả ngắn gọn trong 1 câu: màu tóc, kiểu tóc (thẳng/xoăn/sóng), độ dài, kiểu cắt/tạo dáng (side part, undercut, bob, layered, v.v.). Ví dụ: "tóc đen ngắn side part" hoặc "tóc nâu dài xoăn sóng lơi". Trả lời bằng tiếng Việt.',
                'Only describe the hairstyle in the image, DO NOT describe the person. Brief description in 1 sentence: hair color, type (straight/curly/wavy), length, styling (side part, undercut, bob, layered, etc.). Example: "short black hair with side part" or "long wavy brown hair". Reply in English.'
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
                toast.success(getLabel('Đã tự động thêm mô tả kiểu tóc', 'Hairstyle description auto-added'));
            }
        } catch (error) {
            console.error('Hairstyle analysis error:', error);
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

            {/* Sample Image Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsSampleImageExpanded(!isSampleImageExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Ảnh mẫu kiểu tóc (Kéo thả vào đây)', 'Hairstyle Sample Image (Drag and drop here)')}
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
                                    alt="Sample hairstyle"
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
                                {hairstyleCategories.map((category) => {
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

                        {/* Category Label and Options Grid */}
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

            {/* Hairstyle Suggestions Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsHairstyleSuggestionsExpanded(!isHairstyleSuggestionsExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Gợi ý kiểu tóc', 'Hairstyle Suggestions')}
                    </span>
                    {isHairstyleSuggestionsExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isHairstyleSuggestionsExpanded && (
                    <div className="p-4 space-y-4">
                        {/* Gender Selection Buttons */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => setSelectedGender('female')}
                                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedGender === 'female'
                                    ? 'bg-red-600 text-white'
                                    : 'bg-gray-800 text-white hover:bg-gray-700'
                                    }`}
                            >
                                {getLabel('Nữ', 'Female')}
                            </button>
                            <button
                                onClick={() => setSelectedGender('male')}
                                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedGender === 'male'
                                    ? 'bg-red-600 text-white'
                                    : 'bg-gray-800 text-white hover:bg-gray-700'
                                    }`}
                            >
                                {getLabel('Nam', 'Male')}
                            </button>
                        </div>

                        {/* Gender Label */}
                        <div>
                            <label className="block text-gray-400 text-xs font-medium mb-2 uppercase">
                                {selectedGender === 'male'
                                    ? getLabel('CHÚ RỂ', 'GROOM')
                                    : getLabel('CÔ DÂU', 'BRIDE')}
                            </label>

                            {/* Hairstyle Suggestions List */}
                            {loadingActions ? (
                                <div className="flex items-center justify-center py-4">
                                    <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                </div>
                            ) : currentSuggestions.length > 0 ? (
                                <div className="space-y-2">
                                    {currentSuggestions.map((suggestion) => (
                                        <button
                                            key={suggestion.id}
                                            onClick={() => {
                                                // Add suggestion to prompt using the actual prompt from quick action
                                                const suggestionText = locale === 'vi' ? suggestion.promptVi : suggestion.promptEn;
                                                const currentParts = prompt.split(',').map(p => p.trim()).filter(Boolean);

                                                // Check if already in prompt
                                                const isInPrompt = currentParts.some(part =>
                                                    part.toLowerCase().includes(suggestionText.toLowerCase()) ||
                                                    suggestionText.toLowerCase().includes(part.toLowerCase())
                                                );

                                                if (!isInPrompt) {
                                                    currentParts.push(suggestionText);
                                                    onPromptChange(currentParts.join(', '));
                                                }
                                            }}
                                            className="w-full px-3 py-2.5 rounded-lg text-sm font-medium text-left bg-gray-800 text-white hover:bg-gray-700 transition-colors"
                                        >
                                            {getLabel(suggestion.labelVi, suggestion.labelEn)}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-4 text-gray-400 text-sm">
                                    {getLabel('Chưa có gợi ý nào', 'No suggestions available')}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
