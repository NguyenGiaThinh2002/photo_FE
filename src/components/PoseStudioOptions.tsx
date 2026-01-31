/**
 * Pose Studio Options Component
 * Component cho phần Studio tạo dáng với các tùy chọn pose
 */

'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { ChevronUp, ChevronDown, Check, Pencil, X, Loader2 } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';
import { aiService, QuickAction } from '@/services/ai.service';

interface PoseOption {
    id: string;
    labelVi: string;
    labelEn: string;
}

// Định nghĩa các pose options cho nữ (fallback)
const FEMALE_POSES: PoseOption[] = [
    {
        id: 'slight-pose-leaning',
        labelVi: 'Tạo dáng nhẹ – nghiêng người',
        labelEn: 'Slight pose - leaning body',
    },
    {
        id: 'hand-on-waist',
        labelVi: 'Tay đặt lên eo',
        labelEn: 'Hand on waist',
    },
    {
        id: 'shoulder-tilt-confident',
        labelVi: 'Nghiêng vai – tạo dáng tự tin',
        labelEn: 'Shoulder tilt - confident pose',
    },
    {
        id: 'crossed-legs',
        labelVi: 'Bắt chéo chân',
        labelEn: 'Crossed legs',
    },
    {
        id: 'touching-hair',
        labelVi: 'Chạm tóc',
        labelEn: 'Touching hair',
    },
    {
        id: 'holding-hem',
        labelVi: 'Một tay nắm nhẹ vạt váy/áo',
        labelEn: 'One hand gently holding skirt/shirt hem',
    },
    {
        id: 'hands-in-pockets',
        labelVi: 'Tay trong túi',
        labelEn: 'Hands in pockets',
    },
    {
        id: 'leaning-on-railing',
        labelVi: 'Dựa lan can',
        labelEn: 'Leaning on railing',
    },
];

// Định nghĩa các pose options cho nam (fallback)
const MALE_POSES: PoseOption[] = [
    {
        id: 'arms-crossed',
        labelVi: 'Khoanh tay',
        labelEn: 'Arms crossed',
    },
    {
        id: 'leaning-on-wall',
        labelVi: 'Dựa tường',
        labelEn: 'Leaning against a wall',
    },
    {
        id: 'walking',
        labelVi: 'Đi bộ',
        labelEn: 'Walking',
    },
    {
        id: 'adjusting-tie',
        labelVi: 'Chỉnh cà vạt',
        labelEn: 'Adjusting tie',
    },
    {
        id: 'hands-in-pockets',
        labelVi: 'Tay trong túi',
        labelEn: 'Hands in pockets',
    },
    {
        id: 'sitting-on-stairs',
        labelVi: 'Ngồi cầu thang',
        labelEn: 'Sitting on stairs',
    },
    {
        id: 'looking-into-distance',
        labelVi: 'Nhìn xa',
        labelEn: 'Looking into the distance',
    },
    {
        id: 'leaning-on-car',
        labelVi: 'Dựa xe',
        labelEn: 'Leaning against a car',
    },
    {
        id: 'holding-coffee',
        labelVi: 'Cầm cà phê',
        labelEn: 'Holding coffee',
    },
];

interface PoseStudioOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
    additionalParams?: {
        poseType?: 'female' | 'male' | 'custom';
        selectedPoses?: string[];
        customPoseText?: string;
    };
    onAdditionalParamsChange?: (params: {
        poseType?: 'female' | 'male' | 'custom';
        selectedPoses?: string[];
        customPoseText?: string;
    }) => void;
}

export default function PoseStudioOptions({
    prompt,
    onPromptChange,
    additionalParams: externalAdditionalParams,
    onAdditionalParamsChange,
}: PoseStudioOptionsProps) {
    const locale = useLocale();
    const [isPromptExpanded, setIsPromptExpanded] = useState(true);
    const [isPoseSelectionExpanded, setIsPoseSelectionExpanded] = useState(true);
    const [poseType, setPoseType] = useState<'female' | 'male' | 'custom'>('female');
    const [selectedPoses, setSelectedPoses] = useState<Set<string>>(new Set());
    const [customPoseText, setCustomPoseText] = useState<string>('');
    const [userPrompt, setUserPrompt] = useState<string>(''); // User's manual input

    // State for dynamic quick actions
    const [femalePoseActions, setFemalePoseActions] = useState<QuickAction[]>([]);
    const [malePoseActions, setMalePoseActions] = useState<QuickAction[]>([]);
    const [loadingActions, setLoadingActions] = useState(true);
    
    // Internal state for additional params if not controlled
    const [internalAdditionalParams, setInternalAdditionalParams] = useState<{
        poseType?: 'female' | 'male' | 'custom';
        selectedPoses?: string[];
        customPoseText?: string;
    }>({});
    
    // Use controlled or uncontrolled state
    const additionalParams = externalAdditionalParams !== undefined ? externalAdditionalParams : internalAdditionalParams;

    // Fetch quick actions for poses (separate for female and male)
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);
                const [femaleResult, maleResult] = await Promise.allSettled([
                    aiService.getQuickActions({ category: 'poseStudio', component: 'poses-female' }),
                    aiService.getQuickActions({ category: 'poseStudio', component: 'poses-male' }),
                ]);
                
                if (femaleResult.status === 'fulfilled' && femaleResult.value?.data?.data && Array.isArray(femaleResult.value.data.data)) {
                    setFemalePoseActions(femaleResult.value.data.data);
                }
                
                if (maleResult.status === 'fulfilled' && maleResult.value?.data?.data && Array.isArray(maleResult.value.data.data)) {
                    setMalePoseActions(maleResult.value.data.data);
                }
            } catch (error) {
                console.error('Error loading quick actions:', error);
            } finally {
                setLoadingActions(false);
            }
        };

        loadQuickActions();
    }, []);

    // Build poses from quick actions with fallback
    const femalePoses = useMemo(() => {
        if (femalePoseActions.length > 0) {
            return femalePoseActions
                .filter(action => action.isActive)
                .map(action => ({
                    id: action.id,
                    labelVi: action.labelVi,
                    labelEn: action.labelEn,
                }));
        }
        return FEMALE_POSES;
    }, [femalePoseActions]);

    const malePoses = useMemo(() => {
        if (malePoseActions.length > 0) {
            return malePoseActions
                .filter(action => action.isActive)
                .map(action => ({
                    id: action.id,
                    labelVi: action.labelVi,
                    labelEn: action.labelEn,
                }));
        }
        return MALE_POSES;
    }, [malePoseActions]);

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Initialize default values on mount only
    const isInitialized = useRef(false);
    useEffect(() => {
        if (!isInitialized.current) {
            isInitialized.current = true;
            if (externalAdditionalParams !== undefined) {
                // Controlled mode: sync from external params on mount
                if (externalAdditionalParams.poseType) {
                    setPoseType(externalAdditionalParams.poseType);
                }
                if (externalAdditionalParams.selectedPoses) {
                    setSelectedPoses(new Set(externalAdditionalParams.selectedPoses));
                }
                if (externalAdditionalParams.customPoseText !== undefined) {
                    setCustomPoseText(externalAdditionalParams.customPoseText);
                }
                // Initialize user prompt (extract from current prompt if exists)
                setUserPrompt(prompt);
            } else {
                // Uncontrolled mode: initialize defaults
                const defaultParams = {
                    poseType: 'female' as const,
                    selectedPoses: [] as string[],
                    customPoseText: '',
                };
                setInternalAdditionalParams(defaultParams);
                setUserPrompt('');
                if (onAdditionalParamsChange) {
                    onAdditionalParamsChange(defaultParams);
                }
            }
        }
    }, []); // Only run once on mount

    // Helper function to build pose prompt suffix
    const buildPosePrompt = useCallback((newPoseType: 'female' | 'male' | 'custom', newSelectedPoses: Set<string>, newCustomText: string = '') => {
        const getLabelLocal = (vi: string, en: string) => (locale === 'vi' ? vi : en);
        let posePrompt = '';
        
        if (newPoseType === 'custom' && newCustomText.trim()) {
            posePrompt = newCustomText.trim();
        } else if (newSelectedPoses.size > 0) {
            // Build pose labels from selected poses
            const currentOptions = newPoseType === 'female' ? femalePoses : newPoseType === 'male' ? malePoses : [...femalePoses, ...malePoses];
            const poseLabels = Array.from(newSelectedPoses)
                .map(poseId => {
                    const pose = currentOptions.find(p => p.id === poseId) || 
                                 femalePoses.find(p => p.id === poseId) ||
                                 malePoses.find(p => p.id === poseId);
                    return pose ? getLabelLocal(pose.labelVi, pose.labelEn) : '';
                })
                .filter(Boolean);
            
            if (poseLabels.length > 0) {
                posePrompt = poseLabels.join(', ');
            }
        }
        
        return posePrompt;
    }, [locale, femalePoses, malePoses]);

    // Helper function to update prompt and params (memoized)
    const updatePromptAndParams = useCallback((newPoseType: 'female' | 'male' | 'custom', newSelectedPoses: Set<string>, newCustomText: string = '', basePrompt: string = '') => {
        const posePrompt = buildPosePrompt(newPoseType, newSelectedPoses, newCustomText);
        
        // Combine user prompt and pose prompt
        let newPrompt = basePrompt.trim();
        if (posePrompt && newPrompt) {
            newPrompt = `${newPrompt}. ${posePrompt}`;
        } else if (posePrompt) {
            newPrompt = posePrompt;
        }

        // Update prompt
        onPromptChange(newPrompt);

        // Update additional params
        const newParams = {
            poseType: newPoseType,
            selectedPoses: Array.from(newSelectedPoses),
            customPoseText: newCustomText,
        };
        
        if (onAdditionalParamsChange) {
            onAdditionalParamsChange(newParams);
        } else {
            setInternalAdditionalParams(newParams);
        }
    }, [locale, onPromptChange, onAdditionalParamsChange, buildPosePrompt]);

    // Handle user prompt change
    const handleUserPromptChange = (text: string) => {
        // When user edits the textarea, directly update the prompt
        // and extract user input part (before pose selections)
        onPromptChange(text);
        // Try to extract user prompt by removing pose selections
        // For simplicity, treat the text as the new prompt
        setUserPrompt(text);
    };

    // Handle pose type selection
    const handlePoseTypeChange = (type: 'female' | 'male' | 'custom') => {
        // Prevent unnecessary state updates if clicking the same type
        if (poseType === type) return;
        
        const newPoseType = type;
        const newSelectedPoses = new Set<string>(); // Reset when switching type
        const newCustomText = type === 'custom' ? customPoseText : ''; // Keep custom text if switching to custom
        
        setPoseType(newPoseType);
        setSelectedPoses(newSelectedPoses);
        if (type === 'custom') {
            setCustomPoseText(customPoseText);
        }
        
        // Update immediately
        updatePromptAndParams(newPoseType, newSelectedPoses, newCustomText, userPrompt);
    };

    // Handle custom pose text change
    const handleCustomPoseTextChange = (text: string) => {
        setCustomPoseText(text);
        // Update immediately when typing
        updatePromptAndParams(poseType, selectedPoses, text, userPrompt);
    };

    // Get current pose options based on pose type (memoize logic)
    const currentPoseOptions = useMemo(() => {
        if (poseType === 'female') {
            return femalePoses;
        } else if (poseType === 'male') {
            return malePoses;
        } else {
            return [...femalePoses, ...malePoses];
        }
    }, [poseType, femalePoses, malePoses]);

    // Handle pose option toggle
    const handlePoseToggle = (poseId: string) => {
        const newSelectedPoses = new Set(selectedPoses);
        
        if (newSelectedPoses.has(poseId)) {
            newSelectedPoses.delete(poseId);
        } else {
            newSelectedPoses.add(poseId);
        }
        
        setSelectedPoses(newSelectedPoses);
        
        // Update immediately
        updatePromptAndParams(poseType, newSelectedPoses, customPoseText, userPrompt);
    };

    // Handle clear prompt
    const handleClearPrompt = () => {
        setUserPrompt('');
        updatePromptAndParams(poseType, selectedPoses, customPoseText, '');
    };

    return (
        <div className="w-full space-y-4">
            {/* Prompt Input Section */}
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
                                onChange={(e) => handleUserPromptChange(e.target.value)}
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

            {/* Pose Selection Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsPoseSelectionExpanded(!isPoseSelectionExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Chọn dáng', 'Select pose')}
                    </span>
                    {isPoseSelectionExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isPoseSelectionExpanded && (
                    <div className="p-4 space-y-4">
                        {/* Pose Type Selection - 3 buttons horizontally */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => handlePoseTypeChange('female')}
                                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                    poseType === 'female'
                                        ? 'bg-red-600 text-white'
                                        : 'bg-gray-800 text-white hover:bg-gray-700'
                                }`}
                            >
                                {getLabel('Dáng cho nữ', 'Pose for female')}
                            </button>
                            <button
                                onClick={() => handlePoseTypeChange('male')}
                                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                    poseType === 'male'
                                        ? 'bg-red-600 text-white'
                                        : 'bg-gray-800 text-white hover:bg-gray-700'
                                }`}
                            >
                                {getLabel('Dáng cho nam', 'Pose for male')}
                            </button>
                            <button
                                onClick={() => handlePoseTypeChange('custom')}
                                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                    poseType === 'custom'
                                        ? 'bg-red-600 text-white'
                                        : 'bg-gray-800 text-white hover:bg-gray-700'
                                }`}
                            >
                                {getLabel('Dáng tùy chỉnh', 'Custom pose')}
                            </button>
                        </div>

                        {/* Show checkboxes for female/male, text input for custom */}
                        {poseType === 'custom' ? (
                            <div className="space-y-2">
                                <label className="block text-gray-400 text-xs font-medium mb-2">
                                    {getLabel('Nhập mô tả dáng tùy chỉnh', 'Enter custom pose description')}
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={customPoseText}
                                        onChange={(e) => handleCustomPoseTextChange(e.target.value)}
                                        placeholder={getLabel('VD: đứng tự nhiên, hai tay để dọc thân người', 'e.g., standing naturally, hands at sides')}
                                        className="w-full px-3 py-2 pr-10 bg-white text-gray-900 rounded-lg border border-gray-300 focus:outline-none focus:border-gray-400 placeholder-gray-400"
                                    />
                                    <Pencil className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {loadingActions ? (
                                    <div className="flex items-center justify-center py-4">
                                        <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                        <span className="ml-2 text-gray-400 text-sm">
                                            {getLabel('Đang tải...', 'Loading...')}
                                        </span>
                                    </div>
                                ) : currentPoseOptions.length > 0 ? (
                                    currentPoseOptions.map((pose) => {
                                        const isChecked = selectedPoses.has(pose.id);
                                        return (
                                            <label
                                                key={pose.id}
                                                className="flex items-center gap-3 cursor-pointer group"
                                            >
                                                <div
                                                    className={`relative w-5 h-5 border-2 rounded flex items-center justify-center transition-colors ${
                                                        isChecked
                                                            ? 'bg-red-600 border-red-600'
                                                            : 'bg-transparent border-gray-600 group-hover:border-gray-500'
                                                    }`}
                                                >
                                                    {isChecked && (
                                                        <Check className="w-3 h-3 text-white" />
                                                    )}
                                                </div>
                                                <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                                    {getLabel(pose.labelVi, pose.labelEn)}
                                                </span>
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => handlePoseToggle(pose.id)}
                                                    className="hidden"
                                                />
                                            </label>
                                        );
                                    })
                                ) : (
                                    <div className="text-center py-4 text-gray-400 text-sm">
                                        {getLabel('Chưa có dáng nào', 'No poses available')}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

