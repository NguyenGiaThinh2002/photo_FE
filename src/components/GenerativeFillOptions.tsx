/**
 * Generative Fill Options Component
 * Component cho phần tự động điền với quick actions và prompt input
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { X, ChevronUp, ChevronDown, Pencil, Upload, Loader2 } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';
import toast from 'react-hot-toast';
import { aiService, QuickAction } from '@/services/ai.service';

interface GenerativeFillOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
}

export default function GenerativeFillOptions({
    prompt,
    onPromptChange,
}: GenerativeFillOptionsProps) {
    const locale = useLocale();
    const [isExpanded, setIsExpanded] = useState(true);
    const [quickActions, setQuickActions] = useState<QuickAction[]>([]);
    const [loadingActions, setLoadingActions] = useState(true);

    // Load quick actions from API - filter by generativeFill category
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);
                const response = await aiService.getQuickActions({ 
                    category: 'generativeFill', 
                    component: 'quick-actions' 
                });
                // Response structure: { success: boolean, data: { data: QuickAction[] } }
                if (response.success && response.data?.data) {
                    setQuickActions(response.data.data);
                } else if (response.success && Array.isArray(response.data)) {
                    // Fallback: if data is directly an array
                    setQuickActions(response.data);
                }
            } catch (error) {
                console.error('Error loading quick actions:', error);
                // Fallback to empty array if API fails
                setQuickActions([]);
            } finally {
                setLoadingActions(false);
            }
        };

        loadQuickActions();
    }, []);

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Handle clear prompt
    const handleClearPrompt = () => {
        onPromptChange('');
    };

    // Handle quick action click
    const handleQuickAction = (action: QuickAction) => {
        if (action.id === 'remove-object' && prompt.trim()) {
            // For remove action, append to existing prompt
            onPromptChange(prompt + (locale === 'vi' ? ', ' + action.promptVi : ', ' + action.promptEn));
        } else {
            // For other actions, replace prompt
            onPromptChange(locale === 'vi' ? action.promptVi : action.promptEn);
        }
    };

    return (
        <div className="w-full bg-gray-900 rounded-lg overflow-hidden">
            {/* Header with Title and Collapse Button */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
            >
                <span className="font-medium">
                    {getLabel('Yêu cầu chỉnh sửa', 'Edit Request')}
                </span>
                {isExpanded ? (
                    <ChevronUp className="w-5 h-5" />
                ) : (
                    <ChevronDown className="w-5 h-5" />
                )}
            </button>

            {isExpanded && (
                <div className="p-4 space-y-4">
                    {/* Prompt Input Area */}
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

                    {/* Quick Actions Grid */}
                    {loadingActions ? (
                        <div className="flex items-center justify-center py-4">
                            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                            <span className="ml-2 text-gray-400 text-sm">
                                {getLabel('Đang tải...', 'Loading...')}
                            </span>
                        </div>
                    ) : quickActions.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2">
                            {quickActions.map((action) => (
                                <button
                                    key={action.id}
                                    onClick={() => handleQuickAction(action)}
                                    className="px-3 py-2.5 bg-gray-800 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors text-left font-medium"
                                >
                                    {getLabel(action.labelVi, action.labelEn)}
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-4 text-gray-400 text-sm">
                            {getLabel('Chưa có quick action nào', 'No quick actions available')}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// AI Assistant Component for Generative Fill
export function GenerativeFillAIAssistant({
    prompt,
    onPromptChange,
}: GenerativeFillOptionsProps) {
    const locale = useLocale();
    const [isExpanded, setIsExpanded] = useState(true);
    const [referenceImage, setReferenceImage] = useState<string | null>(null);
    const [descriptionType, setDescriptionType] = useState<'background' | 'outfit'>('background');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Handle image upload and auto-analyze
    const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error(getLabel('File không phải là hình ảnh', 'File is not an image'));
            return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            const base64 = e.target?.result as string;
            setReferenceImage(base64);
            
            // Auto-analyze the image after upload
            await autoAnalyzeImage(base64);
        };
        reader.readAsDataURL(file);

        // Reset input to allow re-selecting same file
        event.target.value = '';
    };

    // Auto-analyze image when uploaded
    const autoAnalyzeImage = async (imageBase64: string) => {
        setIsAnalyzing(true);
        
        try {
            const analysisPrompt = descriptionType === 'background'
                ? getLabel(
                    'Chỉ mô tả nền/cảnh trong ảnh, KHÔNG mô tả người. Mô tả ngắn gọn trong 1 câu: địa điểm, cảnh quan, màu sắc, ánh sáng. Ví dụ: "công viên xanh với ánh nắng chiều" hoặc "phòng studio nền trắng". Trả lời bằng tiếng Việt.',
                    'Only describe the background/scenery in the image, DO NOT describe the person. Brief description in 1 sentence: location, scenery, colors, lighting. Example: "green park with afternoon sunlight" or "white studio background". Reply in English.'
                )
                : getLabel(
                    'Chỉ mô tả trang phục trong ảnh, KHÔNG mô tả người. Mô tả ngắn gọn trong 1 câu: loại trang phục, màu sắc, kiểu dáng. Ví dụ: "áo sơ mi trắng" hoặc "váy đỏ dáng xòe". Trả lời bằng tiếng Việt.',
                    'Only describe the outfit in the image, DO NOT describe the person. Brief description in 1 sentence: type of clothing, color, style. Example: "white dress shirt" or "red flared dress". Reply in English.'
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
                toast.success(getLabel('Đã tự động thêm mô tả', 'Description auto-added'));
            }
        } catch (error) {
            console.error('Auto-analysis error:', error);
            // Silent fail for auto-analyze, user can still click the button
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Handle remove image
    const handleRemoveImage = () => {
        setReferenceImage(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Handle analyze and add to description
    const handleAnalyzeAndAdd = async () => {
        if (!referenceImage) {
            toast.error(getLabel('Vui lòng tải ảnh tham chiếu', 'Please upload reference image'));
            return;
        }

        setIsAnalyzing(true);

        try {
            // Create prompt based on description type
            const analysisPrompt = descriptionType === 'background'
                ? getLabel(
                    'Chỉ mô tả nền/cảnh trong ảnh, KHÔNG mô tả người. Mô tả ngắn gọn trong 1 câu: địa điểm, cảnh quan, màu sắc, ánh sáng. Ví dụ: "công viên xanh với ánh nắng chiều" hoặc "phòng studio nền trắng". Trả lời bằng tiếng Việt.',
                    'Only describe the background/scenery in the image, DO NOT describe the person. Brief description in 1 sentence: location, scenery, colors, lighting. Example: "green park with afternoon sunlight" or "white studio background". Reply in English.'
                )
                : getLabel(
                    'Chỉ mô tả trang phục trong ảnh, KHÔNG mô tả người. Mô tả ngắn gọn trong 1 câu: loại trang phục, màu sắc, kiểu dáng. Ví dụ: "áo sơ mi trắng" hoặc "váy đỏ dáng xòe". Trả lời bằng tiếng Việt.',
                    'Only describe the outfit in the image, DO NOT describe the person. Brief description in 1 sentence: type of clothing, color, style. Example: "white dress shirt" or "red flared dress". Reply in English.'
                );

            // Call AI service to analyze image using Gemini
            const response = await aiService.analyzeImage({
                image: referenceImage,
                prompt: analysisPrompt,
            });

            // Extract description from response
            const description = response.data?.description;

            // Add description to existing prompt
            if (description) {
                const cleanDescription = description.trim();
                const newPrompt = prompt.trim()
                    ? `${prompt}, ${cleanDescription}`
                    : cleanDescription;
                onPromptChange(newPrompt);
                toast.success(getLabel('Đã thêm mô tả vào yêu cầu', 'Description added to request'));
            } else {
                toast.error(getLabel('Không nhận được mô tả từ AI', 'No description received from AI'));
            }
        } catch (error) {
            console.error('Analysis error:', error);
            toast.error(getLabel('Không thể phân tích ảnh', 'Failed to analyze image'));
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="w-full bg-gray-900 rounded-lg overflow-hidden">
            {/* Header with Title and Collapse Button */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
            >
                <span className="font-medium">
                    {getLabel('Trợ lý AI - Kéo thả ảnh tham chiếu', 'AI Assistant - Drag and drop reference image')}
                </span>
                {isExpanded ? (
                    <ChevronUp className="w-5 h-5" />
                ) : (
                    <ChevronDown className="w-5 h-5" />
                )}
            </button>

            {isExpanded && (
                <div className="p-4 space-y-4">
                    {/* Instructional Text */}
                    <p className="text-white text-sm">
                        {getLabel(
                            'Tải ảnh lên để AI phân tích và tự động thêm mô tả vào yêu cầu của bạn.',
                            'Upload image for AI to analyze and automatically add description to your request.'
                        )}
                    </p>

                    {/* Image Upload Area */}
                    <div className="relative">
                        {referenceImage ? (
                            <div className="relative w-full h-32 rounded-lg overflow-hidden border border-gray-700">
                                <img
                                    src={referenceImage}
                                    alt="Reference"
                                    className="w-full h-full object-cover"
                                />
                                <button
                                    onClick={handleRemoveImage}
                                    className="absolute top-2 right-2 p-1 bg-gray-900/80 rounded-full text-white hover:bg-gray-800 transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full h-32 bg-gray-800 border-2 border-dashed border-gray-700 rounded-lg flex flex-col items-center justify-center text-white hover:bg-gray-750 transition-colors"
                            >
                                <Upload className="w-8 h-8 mb-2 text-gray-400" />
                                <span className="text-sm font-medium">
                                    {getLabel('Tải ảnh tham chiếu', 'Upload reference image')}
                                </span>
                            </button>
                        )}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleImageUpload}
                        />
                    </div>

                    {/* Description Type Radio Buttons */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <div className={`relative w-5 h-5 border-2 rounded-full ${descriptionType === 'background' ? 'border-blue-500 bg-blue-500' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                {descriptionType === 'background' && (
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full" />
                                )}
                            </div>
                            <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                {getLabel('Mô tả nền', 'Background description')}
                            </span>
                            <input
                                type="radio"
                                name="description-type"
                                value="background"
                                checked={descriptionType === 'background'}
                                onChange={() => setDescriptionType('background')}
                                className="hidden"
                            />
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <div className={`relative w-5 h-5 border-2 rounded-full ${descriptionType === 'outfit' ? 'border-blue-500 bg-blue-500' : 'border-gray-600 bg-transparent'} transition-colors`}>
                                {descriptionType === 'outfit' && (
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full" />
                                )}
                            </div>
                            <span className="text-white text-sm group-hover:text-gray-200 transition-colors">
                                {getLabel('Mô tả trang phục', 'Outfit description')}
                            </span>
                            <input
                                type="radio"
                                name="description-type"
                                value="outfit"
                                checked={descriptionType === 'outfit'}
                                onChange={() => setDescriptionType('outfit')}
                                className="hidden"
                            />
                        </label>
                    </div>

                    {/* Analyze Button */}
                    <button
                        onClick={handleAnalyzeAndAdd}
                        disabled={!referenceImage || isAnalyzing}
                        className="w-full py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                        {isAnalyzing ? (
                            <span className="flex items-center justify-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin" />
                                {getLabel('Đang phân tích...', 'Analyzing...')}
                            </span>
                        ) : (
                            getLabel('Phân tích & Thêm vào mô tả', 'Analyze & Add to description')
                        )}
                    </button>
                </div>
            )}
        </div>
    );
}
