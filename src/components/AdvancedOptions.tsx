/**
 * Advanced Options Component
 * Component hiển thị các tùy chọn nâng cao với sections collapsible
 * Now fetches quick actions dynamically from API
 */

'use client';

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { ChevronDown, ChevronUp, Check, Loader2 } from 'lucide-react';
import { aiService, QuickAction } from '@/services/ai.service';

interface AdvancedOptionsState {
    lightingEffects: string[];
    vipLighting: string | null;
    options: Record<string, boolean>;
    negativePrompt: string;
}

interface AdvancedOptionsProps {
    options: AdvancedOptionsState;
    onChange: (options: AdvancedOptionsState) => void;
    category?: string; // Category to fetch quick actions for (e.g., 'backgroundReplace')
    onQuickActionsLoaded?: (actions: {
        lightingEffects: QuickAction[];
        vipLighting: QuickAction[];
        options: QuickAction[];
    }) => void; // Callback to pass quick actions to parent
}

interface OptionItem {
    id: string;
    labelVi: string;
    labelEn: string;
}

// Fallback options if API fails
const FALLBACK_LIGHTING_EFFECTS: OptionItem[] = [
    { id: 'rim-light', labelVi: 'Rim light', labelEn: 'Rim light' },
    { id: 'golden-hour', labelVi: 'Giờ vàng', labelEn: 'Golden hour' },
    { id: 'blue-hour', labelVi: 'Giờ xanh', labelEn: 'Blue hour' },
    { id: 'studio-light', labelVi: 'Ánh sáng studio', labelEn: 'Studio lighting' },
    { id: 'natural-light', labelVi: 'Ánh sáng tự nhiên', labelEn: 'Natural light' },
    { id: 'dramatic-light', labelVi: 'Ánh sáng kịch tính', labelEn: 'Dramatic lighting' },
    { id: 'soft-light', labelVi: 'Ánh sáng mềm', labelEn: 'Soft lighting' },
    { id: 'hard-light', labelVi: 'Ánh sáng cứng', labelEn: 'Hard lighting' },
];

const FALLBACK_VIP_LIGHTING: OptionItem[] = [
    { id: 'cinematic', labelVi: 'Cinematic', labelEn: 'Cinematic' },
    { id: 'portrait-pro', labelVi: 'Portrait Pro', labelEn: 'Portrait Pro' },
    { id: 'fashion', labelVi: 'Fashion', labelEn: 'Fashion' },
    { id: 'wedding', labelVi: 'Wedding', labelEn: 'Wedding' },
    { id: 'luxury', labelVi: 'Luxury', labelEn: 'Luxury' },
];

const FALLBACK_GENERAL_OPTIONS: OptionItem[] = [
    { id: 'enhance-quality', labelVi: 'Nâng cao chất lượng', labelEn: 'Enhance quality' },
    { id: 'remove-noises', labelVi: 'Xóa nhiễu', labelEn: 'Remove noises' },
    { id: 'color-correction', labelVi: 'Hiệu chỉnh màu', labelEn: 'Color correction' },
    { id: 'skin-smoothing', labelVi: 'Làm mịn da', labelEn: 'Skin smoothing' },
];

export default function AdvancedOptions({ options, onChange, category = 'backgroundReplace', onQuickActionsLoaded }: AdvancedOptionsProps) {
    const locale = useLocale();
    const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
    
    // State for dynamic quick actions
    const [lightingEffectsActions, setLightingEffectsActions] = useState<QuickAction[]>([]);
    const [vipLightingActions, setVipLightingActions] = useState<QuickAction[]>([]);
    const [generalOptionsActions, setGeneralOptionsActions] = useState<QuickAction[]>([]);
    const [loadingActions, setLoadingActions] = useState(true);

    // Helper to get label
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Fetch quick actions for each component
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);
                
                // Fetch actions for each component
                const [lightingRes, vipRes, optionsRes] = await Promise.allSettled([
                    aiService.getQuickActions({ category, component: 'lightingEffects' }),
                    aiService.getQuickActions({ category, component: 'vipLighting' }),
                    aiService.getQuickActions({ category, component: 'options' }),
                ]);

                // Handle responses - API returns { success: true, data: { data: QuickAction[] } }
                if (lightingRes.status === 'fulfilled' && lightingRes.value?.data?.data) {
                    const actions = lightingRes.value.data.data;
                    setLightingEffectsActions(Array.isArray(actions) ? actions : []);
                }
                if (vipRes.status === 'fulfilled' && vipRes.value?.data?.data) {
                    const actions = vipRes.value.data.data;
                    setVipLightingActions(Array.isArray(actions) ? actions : []);
                }
                if (optionsRes.status === 'fulfilled' && optionsRes.value?.data?.data) {
                    const actions = optionsRes.value.data.data;
                    setGeneralOptionsActions(Array.isArray(actions) ? actions : []);
                }

                // Notify parent component of loaded quick actions
                if (onQuickActionsLoaded) {
                    onQuickActionsLoaded({
                        lightingEffects: lightingRes.status === 'fulfilled' && lightingRes.value?.data?.data
                            ? (Array.isArray(lightingRes.value.data.data) ? lightingRes.value.data.data : [])
                            : [],
                        vipLighting: vipRes.status === 'fulfilled' && vipRes.value?.data?.data
                            ? (Array.isArray(vipRes.value.data.data) ? vipRes.value.data.data : [])
                            : [],
                        options: optionsRes.status === 'fulfilled' && optionsRes.value?.data?.data
                            ? (Array.isArray(optionsRes.value.data.data) ? optionsRes.value.data.data : [])
                            : [],
                    });
                }
            } catch (error) {
                console.error('Error loading quick actions:', error);
            } finally {
                setLoadingActions(false);
            }
        };

        loadQuickActions();
    }, [category, onQuickActionsLoaded]);

    // Toggle section expansion
    const toggleSection = (sectionId: string) => {
        const newExpanded = new Set(expandedSections);
        if (newExpanded.has(sectionId)) {
            newExpanded.delete(sectionId);
        } else {
            newExpanded.add(sectionId);
        }
        setExpandedSections(newExpanded);
    };

    // Handle lighting effects (multiple choice)
    const handleLightingEffectToggle = (effectId: string) => {
        const newEffects = options.lightingEffects.includes(effectId)
            ? options.lightingEffects.filter(id => id !== effectId)
            : [...options.lightingEffects, effectId];
        onChange({
            ...options,
            lightingEffects: newEffects,
        });
    };

    // Handle VIP lighting (single choice)
    const handleVipLightingChange = (lightingId: string | null) => {
        onChange({
            ...options,
            vipLighting: options.vipLighting === lightingId ? null : lightingId,
        });
    };

    // Handle general options toggle
    const handleGeneralOptionToggle = (optionId: string) => {
        onChange({
            ...options,
            options: {
                ...options.options,
                [optionId]: !options.options[optionId],
            },
        });
    };

    // Handle negative prompt change
    const handleNegativePromptChange = (value: string) => {
        onChange({
            ...options,
            negativePrompt: value,
        });
    };

    return (
        <div className="w-full space-y-2">
            {/* Lighting Effects Section */}
            <div className="bg-gray-800 rounded-lg overflow-hidden">
                <button
                    onClick={() => toggleSection('lighting-effects')}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-700 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Hiệu ứng ánh sáng (có thể chọn nhiều)', 'Lighting effects (multiple choice)')}
                    </span>
                    {expandedSections.has('lighting-effects') ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {expandedSections.has('lighting-effects') && (
                    <div className="px-4 pb-3 space-y-2">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-2">
                                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                            </div>
                        ) : lightingEffectsActions.length > 0 ? (
                            lightingEffectsActions.map((action) => {
                                const isSelected = options.lightingEffects.includes(action.id);
                                return (
                                    <label
                                        key={action.id}
                                        className="flex items-center gap-3 cursor-pointer group"
                                    >
                                        <div className={`relative w-5 h-5 border-2 rounded ${isSelected ? 'border-red-600 bg-red-600' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                            {isSelected && (
                                                <Check className="w-4 h-4 text-white absolute top-0.5 left-0.5" />
                                            )}
                                        </div>
                                        <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                            {getLabel(action.labelVi, action.labelEn)}
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => handleLightingEffectToggle(action.id)}
                                            className="hidden"
                                        />
                                    </label>
                                );
                            })
                        ) : (
                            // Fallback to hardcoded options if no API data
                            FALLBACK_LIGHTING_EFFECTS.map((effect) => {
                                const isSelected = options.lightingEffects.includes(effect.id);
                                return (
                                    <label
                                        key={effect.id}
                                        className="flex items-center gap-3 cursor-pointer group"
                                    >
                                        <div className={`relative w-5 h-5 border-2 rounded ${isSelected ? 'border-red-600 bg-red-600' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                            {isSelected && (
                                                <Check className="w-4 h-4 text-white absolute top-0.5 left-0.5" />
                                            )}
                                        </div>
                                        <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                            {getLabel(effect.labelVi, effect.labelEn)}
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => handleLightingEffectToggle(effect.id)}
                                            className="hidden"
                                        />
                                    </label>
                                );
                            })
                        )}
                    </div>
                )}
            </div>

            {/* VIP Lighting Section */}
            <div className="bg-gray-800 rounded-lg overflow-hidden">
                <button
                    onClick={() => toggleSection('vip-lighting')}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-700 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Ánh sáng vip', 'VIP Lighting')}
                    </span>
                    {expandedSections.has('vip-lighting') ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {expandedSections.has('vip-lighting') && (
                    <div className="px-4 pb-3 space-y-2">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-2">
                                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                            </div>
                        ) : vipLightingActions.length > 0 ? (
                            vipLightingActions.map((action) => {
                                const isSelected = options.vipLighting === action.id;
                                return (
                                    <label
                                        key={action.id}
                                        className="flex items-center gap-3 cursor-pointer group"
                                    >
                                        <div className={`relative w-5 h-5 border-2 rounded ${isSelected ? 'border-red-600 bg-red-600' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                            {isSelected && (
                                                <Check className="w-4 h-4 text-white absolute top-0.5 left-0.5" />
                                            )}
                                        </div>
                                        <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                            {getLabel(action.labelVi, action.labelEn)}
                                        </span>
                                        <input
                                            type="radio"
                                            name="vip-lighting"
                                            checked={isSelected}
                                            onChange={() => handleVipLightingChange(action.id)}
                                            className="hidden"
                                        />
                                    </label>
                                );
                            })
                        ) : (
                            // Fallback to hardcoded options if no API data
                            FALLBACK_VIP_LIGHTING.map((lighting) => {
                                const isSelected = options.vipLighting === lighting.id;
                                return (
                                    <label
                                        key={lighting.id}
                                        className="flex items-center gap-3 cursor-pointer group"
                                    >
                                        <div className={`relative w-5 h-5 border-2 rounded ${isSelected ? 'border-red-600 bg-red-600' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                            {isSelected && (
                                                <Check className="w-4 h-4 text-white absolute top-0.5 left-0.5" />
                                            )}
                                        </div>
                                        <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                            {getLabel(lighting.labelVi, lighting.labelEn)}
                                        </span>
                                        <input
                                            type="radio"
                                            name="vip-lighting"
                                            checked={isSelected}
                                            onChange={() => handleVipLightingChange(lighting.id)}
                                            className="hidden"
                                        />
                                    </label>
                                );
                            })
                        )}
                    </div>
                )}
            </div>

            {/* General Options Section */}
            <div className="bg-gray-800 rounded-lg overflow-hidden">
                <button
                    onClick={() => toggleSection('options')}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-700 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Tùy chọn', 'Options')}
                    </span>
                    {expandedSections.has('options') ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {expandedSections.has('options') && (
                    <div className="px-4 pb-3 space-y-2">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-2">
                                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                            </div>
                        ) : generalOptionsActions.length > 0 ? (
                            generalOptionsActions.map((action) => {
                                const isSelected = options.options[action.id] || false;
                                return (
                                    <label
                                        key={action.id}
                                        className="flex items-center gap-3 cursor-pointer group"
                                    >
                                        <div className={`relative w-5 h-5 border-2 rounded ${isSelected ? 'border-red-600 bg-red-600' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                            {isSelected && (
                                                <Check className="w-4 h-4 text-white absolute top-0.5 left-0.5" />
                                            )}
                                        </div>
                                        <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                            {getLabel(action.labelVi, action.labelEn)}
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => handleGeneralOptionToggle(action.id)}
                                            className="hidden"
                                        />
                                    </label>
                                );
                            })
                        ) : (
                            // Fallback to hardcoded options if no API data
                            FALLBACK_GENERAL_OPTIONS.map((option) => {
                                const isSelected = options.options[option.id] || false;
                                return (
                                    <label
                                        key={option.id}
                                        className="flex items-center gap-3 cursor-pointer group"
                                    >
                                        <div className={`relative w-5 h-5 border-2 rounded ${isSelected ? 'border-red-600 bg-red-600' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                            {isSelected && (
                                                <Check className="w-4 h-4 text-white absolute top-0.5 left-0.5" />
                                            )}
                                        </div>
                                        <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                            {getLabel(option.labelVi, option.labelEn)}
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => handleGeneralOptionToggle(option.id)}
                                            className="hidden"
                                        />
                                    </label>
                                );
                            })
                        )}
                    </div>
                )}
            </div>

            {/* Negative Prompt Section */}
            <div className="bg-gray-800 rounded-lg overflow-hidden">
                <button
                    onClick={() => toggleSection('negative-prompt')}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-700 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Negative Prompt (tự động)', 'Negative Prompt (automatic)')}
                    </span>
                    {expandedSections.has('negative-prompt') ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {expandedSections.has('negative-prompt') && (
                    <div className="px-4 pb-3">
                        <textarea
                            value={options.negativePrompt}
                            onChange={(e) => handleNegativePromptChange(e.target.value)}
                            placeholder={getLabel('Nhập negative prompt (tự động thêm vào)...', 'Enter negative prompt (automatically added)...')}
                            className="w-full px-3 py-2 bg-gray-900 text-white border border-gray-700 rounded-lg placeholder-gray-500 resize-none focus:outline-none focus:border-red-500"
                            rows={3}
                        />
                        <p className="mt-2 text-xs text-gray-400">
                            {getLabel('Negative prompt sẽ tự động được thêm vào để loại trừ các yếu tố không mong muốn', 'Negative prompt will be automatically added to exclude unwanted elements')}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
