/**
 * Trend AI Options Component
 * Component cho phần Trend AI với các tùy chọn trend styles
 */

'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { ChevronUp, ChevronDown, Upload, X, Loader2 } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';
import toast from 'react-hot-toast';
import { aiService, QuickAction } from '@/services/ai.service';

interface TrendOption {
    id: string;
    labelVi: string;
    labelEn: string;
}

// Định nghĩa các trend options (fallback)
const TREND_OPTIONS: TrendOption[] = [
    {
        id: '90s-yearbook',
        labelVi: 'Ảnh kỷ yếu 90s',
        labelEn: '90s Yearbook photo',
    },
    {
        id: 'barbie-muse',
        labelVi: 'Nàng thơ Barbie',
        labelEn: 'Barbie muse',
    },
    {
        id: 'red-profile',
        labelVi: 'Profile Red',
        labelEn: 'Red Profile',
    },
    {
        id: 'grab-cycling',
        labelVi: 'Grab đi xe đạp',
        labelEn: 'Grab cycling',
    },
    {
        id: 'painter',
        labelVi: 'Họa sỹ',
        labelEn: 'Painter',
    },
    {
        id: 'art-exhibition',
        labelVi: 'Triển lãm tranh',
        labelEn: 'Art exhibition',
    },
    {
        id: 'mood-in-car',
        labelVi: 'Tâm trạng trên xe',
        labelEn: 'Mood in the car',
    },
    {
        id: 'mood-outside-car',
        labelVi: 'Ngồi ngoài xe tâm trạng',
        labelEn: 'Sitting outside the car, moody',
    },
    {
        id: 'happy-snow',
        labelVi: 'Tuyết Vui',
        labelEn: 'Happy Snow',
    },
    {
        id: 'sad-snow',
        labelVi: 'Tuyết Buồn',
        labelEn: 'Sad Snow',
    },
    {
        id: 'horse-riding',
        labelVi: 'Cưỡi ngựa',
        labelEn: 'Horse riding',
    },
];

interface TrendAIOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
    referenceImage?: string | null;
    onReferenceImageChange?: (image: string | null) => void;
    additionalParams?: {
        selectedTrends?: string[];
    };
    onAdditionalParamsChange?: (params: {
        selectedTrends?: string[];
    }) => void;
    /** Dùng cho tính năng tổng quát (tương tự Trend AI): category + component để fetch quick actions */
    category?: string;
    component?: string;
    sectionLabel?: { vi: string; en: string };
}

export default function TrendAIOptions({
    prompt,
    onPromptChange,
    referenceImage,
    onReferenceImageChange,
    additionalParams: externalAdditionalParams,
    onAdditionalParamsChange,
    category: categoryProp = 'trendAi',
    component: componentProp = 'trends',
    sectionLabel: sectionLabelProp,
}: TrendAIOptionsProps) {
    const locale = useLocale();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const isManualEditRef = useRef(false);
    const isInitialized = useRef(false);
    const [isTrendSelectionExpanded, setIsTrendSelectionExpanded] = useState(true);
    const [isPromptExpanded, setIsPromptExpanded] = useState(true);
    const [selectedTrends, setSelectedTrends] = useState<Set<string>>(new Set());

    // State for dynamic quick actions
    const [trendActions, setTrendActions] = useState<QuickAction[]>([]);
    const [loadingActions, setLoadingActions] = useState(true);

    // Internal state for additional params if not controlled
    const [internalAdditionalParams, setInternalAdditionalParams] = useState<{
        selectedTrends?: string[];
    }>({});

    // Use controlled or uncontrolled state
    const additionalParams = externalAdditionalParams !== undefined ? externalAdditionalParams : internalAdditionalParams;

    const sectionLabel = sectionLabelProp ?? { vi: 'Chọn Trend có sẵn (có thể chọn nhiều)', en: 'Select available Trends (can select multiple)' };

    // Fetch quick actions (trends hoặc tính năng tổng quát)
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);
                const result = await aiService.getQuickActions({ category: categoryProp, component: componentProp });

                if (result?.data?.data && Array.isArray(result.data.data)) {
                    setTrendActions(result.data.data);
                }
            } catch (error) {
                console.error('Error loading quick actions:', error);
            } finally {
                setLoadingActions(false);
            }
        };

        loadQuickActions();
    }, [categoryProp, componentProp]);

    // Build trends from quick actions with fallback
    const trendOptions = useMemo(() => {
        if (trendActions.length > 0) {
            return trendActions
                .filter(action => action.isActive)
                .map(action => ({
                    id: action.id,
                    labelVi: action.labelVi,
                    labelEn: action.labelEn,
                }));
        }
        return TREND_OPTIONS;
    }, [trendActions]);

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Helper function to update prompt from selected trends
    const updatePromptFromTrends = useCallback((trendIds: string[]) => {
        if (trendIds.length === 0) {
            return;
        }

        // Get label helper inside callback to use current locale
        const getLabelLocal = (vi: string, en: string) => (locale === 'vi' ? vi : en);

        const trendLabels = trendIds
            .map(trendId => {
                const trend = trendOptions.find(t => t.id === trendId);
                return trend ? getLabelLocal(trend.labelVi, trend.labelEn) : '';
            })
            .filter(Boolean);

        if (trendLabels.length > 0) {
            // Replace prompt with selected trends (trends override manual input)
            const newPrompt = trendLabels.join(', ');
            onPromptChange(newPrompt);
            isManualEditRef.current = false; // Mark as from trends, not manual
        }
    }, [locale, onPromptChange, trendOptions]);

    // Initialize default values on mount
    useEffect(() => {
        if (!isInitialized.current) {
            isInitialized.current = true;
            if (externalAdditionalParams !== undefined) {
                // Controlled mode: sync from external params on mount
                if (externalAdditionalParams.selectedTrends && externalAdditionalParams.selectedTrends.length > 0) {
                    setSelectedTrends(new Set(externalAdditionalParams.selectedTrends));
                    // Update prompt with external params
                    updatePromptFromTrends(externalAdditionalParams.selectedTrends);
                }
            } else {
                // Uncontrolled mode: initialize defaults
                const defaultParams = {
                    selectedTrends: [] as string[],
                };
                setInternalAdditionalParams(defaultParams);
                if (onAdditionalParamsChange) {
                    onAdditionalParamsChange(defaultParams);
                }
            }
        }
    }, [updatePromptFromTrends]); // Include updatePromptFromTrends in deps

    // Handle trend toggle
    const handleTrendToggle = (trendId: string) => {
        const newSelectedTrends = new Set(selectedTrends);

        if (newSelectedTrends.has(trendId)) {
            newSelectedTrends.delete(trendId);
        } else {
            newSelectedTrends.add(trendId);
        }

        setSelectedTrends(newSelectedTrends);

        // Update prompt from trends only if not manually edited, or if trends are being added
        const trendIds = Array.from(newSelectedTrends);
        if (trendIds.length > 0) {
            // If selecting trends, update prompt from trends
            updatePromptFromTrends(trendIds);
            isManualEditRef.current = false;
        } else {
            // If all trends deselected, clear prompt if it was from trends
            if (!isManualEditRef.current) {
                onPromptChange('');
            }
        }

        // Update additional params
        const newParams = {
            selectedTrends: trendIds,
        };

        if (onAdditionalParamsChange) {
            onAdditionalParamsChange(newParams);
        } else {
            setInternalAdditionalParams(newParams);
        }
    };

    // Handle image upload
    const handleImageUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const getLabelLocal = (vi: string, en: string) => (locale === 'vi' ? vi : en);

        if (!file.type.startsWith('image/')) {
            toast.error(getLabelLocal('Vui lòng chọn file ảnh hợp lệ', 'Please select a valid image file'));
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target?.result as string;
            if (onReferenceImageChange) {
                onReferenceImageChange(base64);
                toast.success(getLabelLocal('Tải ảnh thành công', 'Image uploaded successfully'));
            }
        };
        reader.onerror = () => {
            toast.error(getLabelLocal('Lỗi khi đọc file ảnh', 'Error reading image file'));
        };
        reader.readAsDataURL(file);
    }, [onReferenceImageChange, locale]);

    // Handle remove image
    const handleRemoveImage = useCallback(() => {
        const getLabelLocal = (vi: string, en: string) => (locale === 'vi' ? vi : en);
        if (onReferenceImageChange) {
            onReferenceImageChange(null);
            toast.success(getLabelLocal('Đã xóa ảnh', 'Image removed'));
        }
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }, [onReferenceImageChange, locale]);

    // Handle prompt change manually
    const handlePromptChange = (value: string) => {
        onPromptChange(value);
        // Mark as manual edit if user types something different from selected trends
        const currentTrendLabels = Array.from(selectedTrends)
            .map(trendId => {
                const trend = trendOptions.find(t => t.id === trendId);
                return trend ? getLabel(trend.labelVi, trend.labelEn) : '';
            })
            .filter(Boolean)
            .join(', ');

        if (value.trim() !== currentTrendLabels) {
            isManualEditRef.current = true;
        }
    };

    // Handle clear prompt
    const handleClearPrompt = () => {
        onPromptChange('');
    };

    return (
        <div className="w-full space-y-4">
            {/* Prompt Section - Now at the top */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsPromptExpanded(!isPromptExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Yêu cầu chỉnh sửa', 'Edit Request')}
                    </span>
                    {isPromptExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isPromptExpanded && (
                    <div className="p-4">
                        <div className="relative w-full">
                            <textarea
                                value={prompt}
                                onChange={(e) => handlePromptChange(e.target.value)}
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

            {/* Reference Image Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <div className="p-4">
                    <label className="block text-white text-sm font-medium mb-3">
                        {getLabel('Ảnh tham chiếu', 'Reference Image')}
                    </label>
                    {!referenceImage ? (
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="relative w-full h-40 border-2 border-dashed border-gray-600 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-gray-500 transition-colors group"
                        >
                            <Upload className="w-8 h-8 text-gray-400 mb-2 group-hover:text-gray-300 transition-colors" />
                            <span className="text-gray-400 text-sm group-hover:text-gray-300 transition-colors">
                                {getLabel('Nhấp để tải lên', 'Click to upload')}
                            </span>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                            />
                        </div>
                    ) : (
                        <div className="relative w-full">
                            <div className="relative w-full h-40 rounded-lg overflow-hidden border border-gray-700">
                                <img
                                    src={referenceImage}
                                    alt="Reference"
                                    className="w-full h-full object-cover"
                                />
                                <button
                                    onClick={handleRemoveImage}
                                    className="absolute top-2 right-2 w-8 h-8 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center transition-colors"
                                    title={getLabel('Xóa ảnh', 'Remove image')}
                                >
                                    <X className="w-4 h-4 text-white" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Trend Selection Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsTrendSelectionExpanded(!isTrendSelectionExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel(sectionLabel.vi, sectionLabel.en)}
                    </span>
                    {isTrendSelectionExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isTrendSelectionExpanded && (
                    <div className="p-4">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                <span className="ml-2 text-gray-400 text-sm">
                                    {getLabel('Đang tải...', 'Loading...')}
                                </span>
                            </div>
                        ) : trendOptions.length > 0 ? (
                            <div className="grid grid-cols-2 gap-2">
                                {trendOptions.map((trend) => {
                                    const isSelected = selectedTrends.has(trend.id);
                                    return (
                                        <button
                                            key={trend.id}
                                            onClick={() => handleTrendToggle(trend.id)}
                                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left ${isSelected
                                                ? 'bg-red-600 text-white border-2 border-red-600'
                                                : 'bg-gray-800 text-white border-2 border-gray-700 hover:bg-gray-700 hover:border-gray-600'
                                                }`}
                                        >
                                            {getLabel(trend.labelVi, trend.labelEn)}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-4 text-gray-400 text-sm">
                                {getLabel('Chưa có trend nào', 'No trends available')}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

