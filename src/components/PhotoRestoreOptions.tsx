/**
 * Photo Restore Options Component
 * Component cho phần phục chế ảnh với các tùy chọn phục hồi
 */

'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { ChevronUp, ChevronDown, Check, X, Pencil, Loader2 } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';
import toast from 'react-hot-toast';
import { api } from '@/services';
import { aiService, QuickAction } from '@/services/ai.service';

interface RecoveryOption {
    id: string;
    labelVi: string;
    labelEn: string;
}

// Định nghĩa các recovery options (fallback)
const RECOVERY_OPTIONS: RecoveryOption[] = [
    {
        id: 'colorize',
        labelVi: 'Tô màu',
        labelEn: 'Colorize',
    },
    {
        id: 'sharpen-background',
        labelVi: 'Làm nét nền',
        labelEn: 'Sharpen background',
    },
    {
        id: 'high-quality',
        labelVi: 'Chất lượng cao',
        labelEn: 'High quality',
    },
    {
        id: 'vietnamese-person',
        labelVi: 'Người Việt Nam',
        labelEn: 'Vietnamese person',
    },
];

// Định nghĩa các background color options (fallback)
const BACKGROUND_COLOR_OPTIONS: RecoveryOption[] = [
    {
        id: 'automatic',
        labelVi: 'Tự động',
        labelEn: 'Automatic',
    },
    {
        id: 'white',
        labelVi: 'Trắng',
        labelEn: 'White',
    },
    {
        id: 'blue',
        labelVi: 'Xanh',
        labelEn: 'Blue',
    },
    {
        id: 'gray',
        labelVi: 'Ghi',
        labelEn: 'Gray',
    },
];

// Định nghĩa các options cho dropdowns
const GENDER_OPTIONS = [
    { id: 'unknown', labelVi: 'Không rõ', labelEn: 'Unknown' },
    { id: 'male', labelVi: 'Nam', labelEn: 'Male' },
    { id: 'female', labelVi: 'Nữ', labelEn: 'Female' },
];

const AGE_OPTIONS = [
    { id: 'unknown', labelVi: 'Không rõ', labelEn: 'Unknown' },
    { id: 'child', labelVi: 'Trẻ em', labelEn: 'Child' },
    { id: 'teen', labelVi: 'Thiếu niên', labelEn: 'Teen' },
    { id: 'adult', labelVi: 'Người lớn', labelEn: 'Adult' },
    { id: 'elderly', labelVi: 'Người già', labelEn: 'Elderly' },
];

const SMILE_OPTIONS = [
    { id: 'unknown', labelVi: 'Không rõ', labelEn: 'Unknown' },
    { id: 'no-smile', labelVi: 'Không cười', labelEn: 'No smile' },
    { id: 'slight-smile', labelVi: 'Cười nhẹ', labelEn: 'Slight smile' },
    { id: 'big-smile', labelVi: 'Cười lớn', labelEn: 'Big smile' },
];

interface PhotoRestoreOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
    originalImage?: string | null; // Base64 image for analysis
    additionalParams?: {
        mode?: 'auto-analysis' | 'custom-prompt';
        recoveryOptions?: string[];
        backgroundColor?: string;
        numberOfPeople?: string;
        gender?: string;
        age?: string;
        smile?: string;
        outfitDescription?: string;
        advancedRequirements?: string;
    };
    onAdditionalParamsChange?: (params: {
        mode?: 'auto-analysis' | 'custom-prompt';
        recoveryOptions?: string[];
        backgroundColor?: string;
        numberOfPeople?: string;
        gender?: string;
        age?: string;
        smile?: string;
        outfitDescription?: string;
        advancedRequirements?: string;
    }) => void;
}

export default function PhotoRestoreOptions({
    prompt,
    onPromptChange,
    originalImage,
    additionalParams: externalAdditionalParams,
    onAdditionalParamsChange,
}: PhotoRestoreOptionsProps) {
    const locale = useLocale();
    const [mode, setMode] = useState<'auto-analysis' | 'custom-prompt'>('auto-analysis');
    const [isTextExpanded, setIsTextExpanded] = useState(true);
    const [isRecoveryOptionsExpanded, setIsRecoveryOptionsExpanded] = useState(true);
    const [isBackgroundColorExpanded, setIsBackgroundColorExpanded] = useState(true);
    const [isPersonDetailsExpanded, setIsPersonDetailsExpanded] = useState(true);
    const [isOutfitDescriptionExpanded, setIsOutfitDescriptionExpanded] = useState(true);
    const [isAdvancedRequirementsExpanded, setIsAdvancedRequirementsExpanded] = useState(true);

    const [selectedRecoveryOptions, setSelectedRecoveryOptions] = useState<Set<string>>(
        new Set(['colorize', 'sharpen-background', 'high-quality', 'vietnamese-person'])
    );
    const [selectedBackgroundColor, setSelectedBackgroundColor] = useState<string>('automatic');
    const [numberOfPeople, setNumberOfPeople] = useState<string>('');
    const [selectedGender, setSelectedGender] = useState<string>('unknown');
    const [selectedAge, setSelectedAge] = useState<string>('unknown');
    const [selectedSmile, setSelectedSmile] = useState<string>('unknown');
    const [outfitDescription, setOutfitDescription] = useState<string>('');
    const [advancedRequirements, setAdvancedRequirements] = useState<string>('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // State for dynamic quick actions
    const [recoveryOptionsActions, setRecoveryOptionsActions] = useState<QuickAction[]>([]);
    const [backgroundColorActions, setBackgroundColorActions] = useState<QuickAction[]>([]);
    const [loadingActions, setLoadingActions] = useState(true);

    // Internal state for additional params if not controlled
    const [internalAdditionalParams, setInternalAdditionalParams] = useState<{
        mode?: 'auto-analysis' | 'custom-prompt';
        recoveryOptions?: string[];
        backgroundColor?: string;
        numberOfPeople?: string;
        gender?: string;
        age?: string;
        smile?: string;
        outfitDescription?: string;
        advancedRequirements?: string;
    }>({});

    // Use controlled or uncontrolled state
    const additionalParams = externalAdditionalParams !== undefined ? externalAdditionalParams : internalAdditionalParams;

    const genderDropdownRef = useRef<HTMLDivElement>(null);
    const ageDropdownRef = useRef<HTMLDivElement>(null);
    const smileDropdownRef = useRef<HTMLDivElement>(null);
    const advancedRequirementsTextareaRef = useRef<HTMLTextAreaElement>(null);
    const [showGenderDropdown, setShowGenderDropdown] = useState(false);
    const [showAgeDropdown, setShowAgeDropdown] = useState(false);
    const [showSmileDropdown, setShowSmileDropdown] = useState(false);

    // Fetch quick actions for recovery options and background colors
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);
                const [recoveryResult, bgColorResult] = await Promise.allSettled([
                    aiService.getQuickActions({ category: 'photoRestore', component: 'recovery-options' }),
                    aiService.getQuickActions({ category: 'photoRestore', component: 'background-color' }),
                ]);
                
                if (recoveryResult.status === 'fulfilled' && recoveryResult.value?.data?.data && Array.isArray(recoveryResult.value.data.data)) {
                    setRecoveryOptionsActions(recoveryResult.value.data.data);
                }
                
                if (bgColorResult.status === 'fulfilled' && bgColorResult.value?.data?.data && Array.isArray(bgColorResult.value.data.data)) {
                    setBackgroundColorActions(bgColorResult.value.data.data);
                }
            } catch (error) {
                console.error('Error loading quick actions:', error);
            } finally {
                setLoadingActions(false);
            }
        };

        loadQuickActions();
    }, []);

    // Build recovery options from quick actions with fallback
    const recoveryOptions = useMemo(() => {
        if (recoveryOptionsActions.length > 0) {
            return recoveryOptionsActions
                .filter(action => action.isActive)
                .map(action => ({
                    id: action.id,
                    labelVi: action.labelVi,
                    labelEn: action.labelEn,
                }));
        }
        return RECOVERY_OPTIONS;
    }, [recoveryOptionsActions]);

    // Build background color options from quick actions with fallback
    const backgroundColors = useMemo(() => {
        if (backgroundColorActions.length > 0) {
            return backgroundColorActions
                .filter(action => action.isActive)
                .map(action => ({
                    id: action.id,
                    labelVi: action.labelVi,
                    labelEn: action.labelEn,
                }));
        }
        return BACKGROUND_COLOR_OPTIONS;
    }, [backgroundColorActions]);

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Build comprehensive prompt from all selections
    const buildPromptFromSelections = () => {
        const promptParts: string[] = [];

        // Start with base prompt
        const basePrompt = getLabel('Phục chế ảnh', 'Photo restoration');
        promptParts.push(basePrompt);

        // Add recovery options
        if (selectedRecoveryOptions.size > 0) {
            const recoveryTexts = Array.from(selectedRecoveryOptions)
                .map(optionId => {
                    const option = recoveryOptions.find(opt => opt.id === optionId);
                    return option ? getLabel(option.labelVi, option.labelEn) : null;
                })
                .filter((text): text is string => text !== null);
            
            if (recoveryTexts.length > 0) {
                promptParts.push(`${getLabel('Tùy chọn phục hồi: ', 'Recovery options: ')}${recoveryTexts.join(', ')}`);
            }
        }

        // Add background color if not automatic
        if (selectedBackgroundColor && selectedBackgroundColor !== 'automatic') {
            const bgColor = backgroundColors.find(opt => opt.id === selectedBackgroundColor);
            if (bgColor) {
                promptParts.push(`${getLabel('Màu nền: ', 'Background color: ')}${getLabel(bgColor.labelVi, bgColor.labelEn)}`);
            }
        }

        // Add person details if provided
        if (numberOfPeople.trim()) {
            promptParts.push(`${getLabel('Số người: ', 'Number of people: ')}${numberOfPeople}`);
        }

        if (selectedGender && selectedGender !== 'unknown') {
            const genderOption = GENDER_OPTIONS.find(opt => opt.id === selectedGender);
            if (genderOption) {
                promptParts.push(`${getLabel('Giới tính: ', 'Gender: ')}${getLabel(genderOption.labelVi, genderOption.labelEn)}`);
            }
        }

        if (selectedAge && selectedAge !== 'unknown') {
            const ageOption = AGE_OPTIONS.find(opt => opt.id === selectedAge);
            if (ageOption) {
                promptParts.push(`${getLabel('Độ tuổi: ', 'Age: ')}${getLabel(ageOption.labelVi, ageOption.labelEn)}`);
            }
        }

        if (selectedSmile && selectedSmile !== 'unknown') {
            const smileOption = SMILE_OPTIONS.find(opt => opt.id === selectedSmile);
            if (smileOption) {
                promptParts.push(`${getLabel('Nụ cười: ', 'Smile: ')}${getLabel(smileOption.labelVi, smileOption.labelEn)}`);
            }
        }

        // Add outfit description if provided
        if (outfitDescription.trim()) {
            promptParts.push(`${getLabel('Trang phục: ', 'Outfit: ')}${outfitDescription}`);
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
    }, [selectedRecoveryOptions, selectedBackgroundColor, numberOfPeople, selectedGender, selectedAge, selectedSmile, outfitDescription, locale]);

    // Sync state with additional params when they change externally
    useEffect(() => {
        if (additionalParams?.mode && additionalParams.mode !== mode) {
            setMode(additionalParams.mode);
        }
        if (additionalParams?.recoveryOptions) {
            setSelectedRecoveryOptions(new Set(additionalParams.recoveryOptions));
        }
        if (additionalParams?.backgroundColor && additionalParams.backgroundColor !== selectedBackgroundColor) {
            setSelectedBackgroundColor(additionalParams.backgroundColor);
        }
        if (additionalParams?.numberOfPeople !== undefined && additionalParams.numberOfPeople !== numberOfPeople) {
            setNumberOfPeople(additionalParams.numberOfPeople);
        }
        if (additionalParams?.gender && additionalParams.gender !== selectedGender) {
            setSelectedGender(additionalParams.gender);
        }
        if (additionalParams?.age && additionalParams.age !== selectedAge) {
            setSelectedAge(additionalParams.age);
        }
        if (additionalParams?.smile && additionalParams.smile !== selectedSmile) {
            setSelectedSmile(additionalParams.smile);
        }
        if (additionalParams?.outfitDescription !== undefined && additionalParams.outfitDescription !== outfitDescription) {
            setOutfitDescription(additionalParams.outfitDescription);
        }
        if (additionalParams?.advancedRequirements !== undefined && additionalParams.advancedRequirements !== advancedRequirements) {
            setAdvancedRequirements(additionalParams.advancedRequirements);
        }
    }, [additionalParams]);

    // Initialize default values on mount
    useEffect(() => {
        if (!externalAdditionalParams) {
            const defaultParams: typeof internalAdditionalParams = {
                mode: 'auto-analysis' as const,
                recoveryOptions: ['colorize', 'sharpen-background', 'high-quality', 'vietnamese-person'],
                backgroundColor: 'automatic',
                numberOfPeople: '',
                gender: 'unknown',
                age: 'unknown',
                smile: 'unknown',
                outfitDescription: '',
                advancedRequirements: '',
            };
            setInternalAdditionalParams(defaultParams);
            if (onAdditionalParamsChange) {
                onAdditionalParamsChange(defaultParams);
            }
        }
    }, []); // Only run on mount

    // Handle analyze image and generate description
    const handleAnalyzeImage = async () => {
        if (!originalImage) {
            toast.error(getLabel('Vui lòng tải ảnh gốc trước', 'Please upload original image first'));
            return;
        }

        setIsAnalyzing(true);

        try {
            // Analysis prompt for photo restoration
            const analysisPrompt = getLabel(
                'Phân tích chi tiết bức ảnh này cho việc phục chế. Mô tả: tình trạng ảnh, hư hỏng, thiếu sót, màu sắc, chi tiết người, trang phục, nền, ánh sáng, phong cách, chất lượng. Mô tả ngắn gọn và chi tiết bằng tiếng Việt theo format markdown.',
                'Analyze this image in detail for restoration. Describe: image condition, damage, missing parts, colors, person details, clothing, background, lighting, style, quality. Provide a concise and detailed description in English in markdown format.'
            );

            // Call AI service to analyze image
            // Try to call API endpoint for image analysis
            try {
                const response = await api.post('/ai/analyze-image', {
                    image: originalImage,
                    prompt: analysisPrompt,
                });

                if (response.data?.success && response.data?.data) {
                    const analysisResult = response.data.data.description || response.data.data.analysis || '';

                    if (analysisResult) {
                        setAdvancedRequirements(analysisResult);
                        const newParams = {
                            ...additionalParams,
                            advancedRequirements: analysisResult,
                        };
                        if (onAdditionalParamsChange) {
                            onAdditionalParamsChange(newParams);
                        } else {
                            setInternalAdditionalParams(newParams);
                        }
                        toast.success(getLabel('Đã phân tích và tạo mô tả tự động', 'Image analyzed and description generated'));
                        return;
                    }
                }
            } catch (apiError: any) {
                // API endpoint error, fallback to manual analysis
            }

            // Fallback: Generate analysis based on current selections
            const genderLabel = getLabel(
                GENDER_OPTIONS.find(opt => opt.id === selectedGender)?.labelVi || 'Không rõ',
                GENDER_OPTIONS.find(opt => opt.id === selectedGender)?.labelEn || 'Unknown'
            );
            const ageLabel = getLabel(
                AGE_OPTIONS.find(opt => opt.id === selectedAge)?.labelVi || 'Không rõ',
                AGE_OPTIONS.find(opt => opt.id === selectedAge)?.labelEn || 'Unknown'
            );
            const smileLabel = getLabel(
                SMILE_OPTIONS.find(opt => opt.id === selectedSmile)?.labelVi || 'Không rõ',
                SMILE_OPTIONS.find(opt => opt.id === selectedSmile)?.labelEn || 'Unknown'
            );
            const selectedBgColor = backgroundColors.find(c => c.id === selectedBackgroundColor);
            const bgColorLabel = selectedBgColor 
                ? getLabel(selectedBgColor.labelVi, selectedBgColor.labelEn)
                : getLabel(
                    selectedBackgroundColor === 'automatic' ? 'Tự động' : selectedBackgroundColor === 'white' ? 'Trắng' : selectedBackgroundColor === 'blue' ? 'Xanh' : 'Ghi',
                    selectedBackgroundColor === 'automatic' ? 'Automatic' : selectedBackgroundColor === 'white' ? 'White' : selectedBackgroundColor === 'blue' ? 'Blue' : 'Gray'
                );

            const mockAnalysis = getLabel(
                `Dưới đây là phân tích chi tiết về bức ảnh:

**I. Mô tả chi tiết**
- Tình trạng ảnh: Cần phục chế và nâng cao chất lượng
- Hư hỏng: Cần phân tích chi tiết từ ảnh
- Thiếu sót: Cần bổ sung các phần bị mất hoặc mờ

**II. Người trong ảnh**
- Số lượng: ${numberOfPeople || 'Chưa xác định'}
- Giới tính: ${genderLabel}
- Độ tuổi: ${ageLabel}
- Biểu cảm: ${smileLabel}

**III. Trang phục**
${outfitDescription ? `- ${outfitDescription}` : '- Cần phân tích chi tiết từ ảnh'}

**IV. Nền và môi trường**
- Màu nền: ${bgColorLabel}
- Cảnh quan: Cần phân tích từ ảnh

**V. Ánh sáng và màu sắc**
- Ánh sáng: Cần phân tích và điều chỉnh
- Màu sắc: ${selectedRecoveryOptions.has('colorize') ? 'Cần tô màu tự động' : 'Giữ nguyên màu sắc gốc'}

**VI. Tùy chọn phục hồi**
${Array.from(selectedRecoveryOptions).map(opt => {
                    const option = recoveryOptions.find(o => o.id === opt);
                    return option ? `- ${getLabel(option.labelVi, option.labelEn)}` : '';
                }).filter(Boolean).join('\n')}`,
                `Below is a detailed analysis of the image:

**I. Detailed Description**
- Image Condition: Needs restoration and quality enhancement
- Damage: Needs detailed analysis from image
- Missing Parts: Needs to fill in missing or blurred areas

**II. Person(s) in Image**
- Count: ${numberOfPeople || 'Not specified'}
- Gender: ${genderLabel}
- Age: ${ageLabel}
- Expression: ${smileLabel}

**III. Clothing**
${outfitDescription ? `- ${outfitDescription}` : '- Needs detailed analysis from image'}

**IV. Background and Environment**
- Background Color: ${bgColorLabel}
- Landscape: Needs analysis from image

**V. Lighting and Colors**
- Lighting: Needs analysis and adjustment
- Colors: ${selectedRecoveryOptions.has('colorize') ? 'Needs automatic colorization' : 'Keep original colors'}

**VI. Recovery Options**
${Array.from(selectedRecoveryOptions).map(opt => {
                    const option = recoveryOptions.find(o => o.id === opt);
                    return option ? `- ${getLabel(option.labelVi, option.labelEn)}` : '';
                }).filter(Boolean).join('\n')}`
            );

            setAdvancedRequirements(mockAnalysis);
            const newParams = {
                ...additionalParams,
                advancedRequirements: mockAnalysis,
            };
            if (onAdditionalParamsChange) {
                onAdditionalParamsChange(newParams);
            } else {
                setInternalAdditionalParams(newParams);
            }
            toast.success(getLabel('Đã tạo mô tả tự động dựa trên lựa chọn', 'Auto-generated description based on selections'));
        } catch (error: any) {
            console.error('Image analysis error:', error);
            toast.error(getLabel('Không thể phân tích ảnh', 'Could not analyze image'));
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (genderDropdownRef.current && !genderDropdownRef.current.contains(event.target as Node)) {
                setShowGenderDropdown(false);
            }
            if (ageDropdownRef.current && !ageDropdownRef.current.contains(event.target as Node)) {
                setShowAgeDropdown(false);
            }
            if (smileDropdownRef.current && !smileDropdownRef.current.contains(event.target as Node)) {
                setShowSmileDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Handle mode selection
    const handleModeChange = async (newMode: 'auto-analysis' | 'custom-prompt') => {
        const previousMode = mode;
        setMode(newMode);
        const newParams = {
            ...additionalParams,
            mode: newMode,
        };
        if (onAdditionalParamsChange) {
            onAdditionalParamsChange(newParams);
        } else {
            setInternalAdditionalParams(newParams);
        }

        // When switching to 'custom-prompt' mode, automatically analyze image and generate description
        if (newMode === 'custom-prompt' && originalImage && previousMode !== 'custom-prompt') {
            // Automatically trigger image analysis to generate description
            // This will create/update the advanced requirements section
            await handleAnalyzeImage();
        }
    };

    // Handle recovery option toggle
    const handleRecoveryOptionToggle = (optionId: string) => {
        const newSelectedOptions = new Set(selectedRecoveryOptions);

        if (newSelectedOptions.has(optionId)) {
            newSelectedOptions.delete(optionId);
        } else {
            newSelectedOptions.add(optionId);
        }

        setSelectedRecoveryOptions(newSelectedOptions);

        const newParams = {
            ...additionalParams,
            recoveryOptions: Array.from(newSelectedOptions),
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

    // Handle person details changes
    const handlePersonDetailChange = (field: 'numberOfPeople' | 'gender' | 'age' | 'smile' | 'outfitDescription' | 'advancedRequirements', value: string) => {
        if (field === 'numberOfPeople') {
            setNumberOfPeople(value);
        } else if (field === 'gender') {
            setSelectedGender(value);
            setShowGenderDropdown(false);
        } else if (field === 'age') {
            setSelectedAge(value);
            setShowAgeDropdown(false);
        } else if (field === 'smile') {
            setSelectedSmile(value);
            setShowSmileDropdown(false);
        } else if (field === 'outfitDescription') {
            setOutfitDescription(value);
        } else if (field === 'advancedRequirements') {
            setAdvancedRequirements(value);
        }

        const newParams = {
            ...additionalParams,
            [field]: value,
        };

        if (onAdditionalParamsChange) {
            onAdditionalParamsChange(newParams);
        } else {
            setInternalAdditionalParams(newParams);
        }
    };

    // Handle clear advanced requirements
    const handleClearAdvancedRequirements = () => {
        setAdvancedRequirements('');
        handlePersonDetailChange('advancedRequirements', '');
    };

    // Initialize prompt with default value if empty on mount
    useEffect(() => {
        if (!prompt.trim()) {
            onPromptChange(getLabel('Phục chế ảnh', 'Photo restoration'));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="w-full space-y-4">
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

            {/* Mode Selection */}
            <div className="flex gap-2">
                <button
                    onClick={() => handleModeChange('auto-analysis')}
                    className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${mode === 'auto-analysis'
                        ? 'bg-gray-700 text-white'
                        : 'bg-gray-800 text-white hover:bg-gray-700'
                        }`}
                >
                    {getLabel('Tự động phân tích', 'Automatic analysis')}
                </button>
                <button
                    onClick={() => handleModeChange('custom-prompt')}
                    className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${mode === 'custom-prompt'
                        ? 'bg-gray-700 text-white'
                        : 'bg-gray-800 text-white hover:bg-gray-700'
                        }`}
                >
                    {getLabel('Tạo mô tả (Prompt)', 'Create description (Prompt)')}
                </button>
            </div>

            {/* Recovery Options Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsRecoveryOptionsExpanded(!isRecoveryOptionsExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Tùy chọn phục hồi', 'Recovery options')}
                    </span>
                    {isRecoveryOptionsExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isRecoveryOptionsExpanded && (
                    <div className="p-4 space-y-2">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                <span className="ml-2 text-gray-400 text-sm">
                                    {getLabel('Đang tải...', 'Loading...')}
                                </span>
                            </div>
                        ) : recoveryOptions.length > 0 ? (
                            recoveryOptions.map((option) => {
                                const isChecked = selectedRecoveryOptions.has(option.id);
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
                                            onChange={() => handleRecoveryOptionToggle(option.id)}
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
                    <div className="p-4">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                <span className="ml-2 text-gray-400 text-sm">
                                    {getLabel('Đang tải...', 'Loading...')}
                                </span>
                            </div>
                        ) : backgroundColors.length > 0 ? (
                            <div className="flex gap-4 flex-wrap">
                                {backgroundColors.map((color) => {
                                    const isSelected = selectedBackgroundColor === color.id;
                                    return (
                                        <label key={color.id} className="flex items-center gap-3 cursor-pointer group">
                                            <div className={`relative w-5 h-5 border-2 rounded-full flex items-center justify-center ${isSelected ? 'border-blue-500 bg-blue-500' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                                {isSelected && (
                                                    <div className="w-2 h-2 bg-white rounded-full" />
                                                )}
                                            </div>
                                            <span className="text-white text-sm group-hover:text-gray-200 transition-colors whitespace-nowrap">
                                                {getLabel(color.labelVi, color.labelEn)}
                                            </span>
                                            <input
                                                type="radio"
                                                name="background-color"
                                                value={color.id}
                                                checked={isSelected}
                                                onChange={() => handleBackgroundColorSelect(color.id)}
                                                className="hidden"
                                            />
                                        </label>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-4 text-gray-400 text-sm">
                                {getLabel('Chưa có màu nền nào', 'No background colors available')}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Person Details Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsPersonDetailsExpanded(!isPersonDetailsExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Thông tin người', 'Person Information')}
                    </span>
                    {isPersonDetailsExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isPersonDetailsExpanded && (
                    <div className="p-4 space-y-3">
                        {/* Number of People */}
                        <div>
                            <label className="block text-gray-400 text-xs font-medium mb-2">
                                {getLabel('Số người', 'Number of people')}
                            </label>
                            <input
                                type="text"
                                value={numberOfPeople}
                                onChange={(e) => handlePersonDetailChange('numberOfPeople', e.target.value)}
                                placeholder={getLabel('Nhập số người', 'Enter number of people')}
                                className="w-full px-3 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:border-gray-600 placeholder-gray-500"
                            />
                        </div>

                        {/* Gender Dropdown */}
                        <div className="relative" ref={genderDropdownRef}>
                            <label className="block text-gray-400 text-xs font-medium mb-2">
                                {getLabel('Giới tính', 'Gender')}
                            </label>
                            <button
                                onClick={() => setShowGenderDropdown(!showGenderDropdown)}
                                className="w-full px-3 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 hover:bg-gray-700 transition-colors text-left flex items-center justify-between"
                            >
                                <span>
                                    {getLabel(
                                        GENDER_OPTIONS.find(opt => opt.id === selectedGender)?.labelVi || 'Không rõ',
                                        GENDER_OPTIONS.find(opt => opt.id === selectedGender)?.labelEn || 'Unknown'
                                    )}
                                </span>
                                {showGenderDropdown ? (
                                    <ChevronUp className="w-4 h-4" />
                                ) : (
                                    <ChevronDown className="w-4 h-4" />
                                )}
                            </button>
                            {showGenderDropdown && (
                                <div className="absolute z-50 w-full mt-2 bg-gray-800 rounded-lg border border-gray-700 shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                                    {GENDER_OPTIONS.map((option) => (
                                        <button
                                            key={option.id}
                                            onClick={() => handlePersonDetailChange('gender', option.id)}
                                            className={`w-full px-3 py-2.5 text-sm font-medium text-left transition-colors first:rounded-t-lg last:rounded-b-lg ${selectedGender === option.id
                                                ? 'bg-gray-700 text-white'
                                                : 'text-gray-300 hover:bg-gray-700'
                                                }`}
                                        >
                                            {getLabel(option.labelVi, option.labelEn)}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Age Dropdown */}
                        <div className="relative" ref={ageDropdownRef}>
                            <label className="block text-gray-400 text-xs font-medium mb-2">
                                {getLabel('Độ tuổi', 'Age')}
                            </label>
                            <button
                                onClick={() => setShowAgeDropdown(!showAgeDropdown)}
                                className="w-full px-3 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 hover:bg-gray-700 transition-colors text-left flex items-center justify-between"
                            >
                                <span>
                                    {getLabel(
                                        AGE_OPTIONS.find(opt => opt.id === selectedAge)?.labelVi || 'Không rõ',
                                        AGE_OPTIONS.find(opt => opt.id === selectedAge)?.labelEn || 'Unknown'
                                    )}
                                </span>
                                {showAgeDropdown ? (
                                    <ChevronUp className="w-4 h-4" />
                                ) : (
                                    <ChevronDown className="w-4 h-4" />
                                )}
                            </button>
                            {showAgeDropdown && (
                                <div className="absolute z-50 w-full mt-2 bg-gray-800 rounded-lg border border-gray-700 shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                                    {AGE_OPTIONS.map((option) => (
                                        <button
                                            key={option.id}
                                            onClick={() => handlePersonDetailChange('age', option.id)}
                                            className={`w-full px-3 py-2.5 text-sm font-medium text-left transition-colors first:rounded-t-lg last:rounded-b-lg ${selectedAge === option.id
                                                ? 'bg-gray-700 text-white'
                                                : 'text-gray-300 hover:bg-gray-700'
                                                }`}
                                        >
                                            {getLabel(option.labelVi, option.labelEn)}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Smile Dropdown */}
                        <div className="relative" ref={smileDropdownRef}>
                            <label className="block text-gray-400 text-xs font-medium mb-2">
                                {getLabel('Nụ cười', 'Smile')}
                            </label>
                            <button
                                onClick={() => setShowSmileDropdown(!showSmileDropdown)}
                                className="w-full px-3 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 hover:bg-gray-700 transition-colors text-left flex items-center justify-between"
                            >
                                <span>
                                    {getLabel(
                                        SMILE_OPTIONS.find(opt => opt.id === selectedSmile)?.labelVi || 'Không rõ',
                                        SMILE_OPTIONS.find(opt => opt.id === selectedSmile)?.labelEn || 'Unknown'
                                    )}
                                </span>
                                {showSmileDropdown ? (
                                    <ChevronUp className="w-4 h-4" />
                                ) : (
                                    <ChevronDown className="w-4 h-4" />
                                )}
                            </button>
                            {showSmileDropdown && (
                                <div className="absolute z-50 w-full mt-2 bg-gray-800 rounded-lg border border-gray-700 shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                                    {SMILE_OPTIONS.map((option) => (
                                        <button
                                            key={option.id}
                                            onClick={() => handlePersonDetailChange('smile', option.id)}
                                            className={`w-full px-3 py-2.5 text-sm font-medium text-left transition-colors first:rounded-t-lg last:rounded-b-lg ${selectedSmile === option.id
                                                ? 'bg-gray-700 text-white'
                                                : 'text-gray-300 hover:bg-gray-700'
                                                }`}
                                        >
                                            {getLabel(option.labelVi, option.labelEn)}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>


        </div>
    );
}
