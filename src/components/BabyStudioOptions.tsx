/**
 * Baby Studio Options Component
 * Component cho phần Studio cho Bé với concept selection
 */

'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocale } from 'next-intl';
import { ChevronUp, ChevronDown, Loader2, X, Upload } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';
import toast from 'react-hot-toast';
import { aiService, QuickAction } from '@/services/ai.service';

interface ConceptOption {
    id: string;
    labelVi: string;
    labelEn: string;
}

// Định nghĩa các concept options cho Bé trai
const BOY_CONCEPTS: ConceptOption[] = [
    {
        id: 'boy',
        labelVi: 'Bé trai',
        labelEn: 'Boy',
    },
    {
        id: 'girl',
        labelVi: 'Bé gái',
        labelEn: 'Girl',
    },
    {
        id: 'fashion',
        labelVi: 'Thời trang',
        labelEn: 'Fashion',
    },
    {
        id: 'kid-entrepreneur',
        labelVi: 'Doanh nhân nhí',
        labelEn: 'Kid Entrepreneur',
    },
    {
        id: 'student',
        labelVi: 'Thư sinh',
        labelEn: 'Student/Scholar',
    },
    {
        id: 'green-birthday',
        labelVi: 'Sinh nhật Xanh',
        labelEn: 'Green Birthday',
    },
    {
        id: 'kid-pilot',
        labelVi: 'Phi công nhí',
        labelEn: 'Kid Pilot',
    },
    {
        id: 'superhero',
        labelVi: 'Siêu anh hùng',
        labelEn: 'Superhero',
    },
    {
        id: 'explorer',
        labelVi: 'Nhà thám hiểm',
        labelEn: 'Explorer',
    },
    {
        id: 'football-player',
        labelVi: 'Cầu thủ bóng đá',
        labelEn: 'Football Player',
    },
    {
        id: 'teddy-bear',
        labelVi: 'Gấu Teddy',
        labelEn: 'Teddy Bear',
    },
    {
        id: 'brown-birthday',
        labelVi: 'Sinh nhật Nâu',
        labelEn: 'Brown Birthday',
    },
    {
        id: 'first-birthday',
        labelVi: 'Sinh nhật 1 tuổi',
        labelEn: '1st Birthday',
    },
    {
        id: 'vintage',
        labelVi: 'Vintage',
        labelEn: 'Vintage',
    },
    {
        id: 'korean-minimalist',
        labelVi: 'Tối giản Hàn Quốc',
        labelEn: 'Korean Minimalist',
    },
    {
        id: 'dinosaur',
        labelVi: 'Khủng long',
        labelEn: 'Dinosaur',
    },
    {
        id: 'investigator',
        labelVi: 'Nhà điều tra',
        labelEn: 'Investigator',
    },
    {
        id: 'safari',
        labelVi: 'Safari',
        labelEn: 'Safari',
    },
];

// Định nghĩa các concept options cho Bé gái
const GIRL_CONCEPTS: ConceptOption[] = [
    {
        id: 'boy',
        labelVi: 'Bé trai',
        labelEn: 'Boy',
    },
    {
        id: 'girl',
        labelVi: 'Bé gái',
        labelEn: 'Girl',
    },
    {
        id: 'candy',
        labelVi: 'Kẹo ngọt',
        labelEn: 'Candy/Sweets',
    },
    {
        id: 'fairy-tale',
        labelVi: 'Cổ tích',
        labelEn: 'Fairy tale',
    },
    {
        id: 'white-rabbit',
        labelVi: 'Thỏ trắng',
        labelEn: 'White rabbit',
    },
    {
        id: 'tea-party',
        labelVi: 'Tiệc trà',
        labelEn: 'Tea party',
    },
    {
        id: 'princess',
        labelVi: 'Công chúa',
        labelEn: 'Princess',
    },
    {
        id: 'little-chef',
        labelVi: 'Đầu bếp nhí',
        labelEn: 'Little chef',
    },
    {
        id: 'little-artist',
        labelVi: 'Họa sĩ nhí',
        labelEn: 'Little artist',
    },
    {
        id: 'angel',
        labelVi: 'Thiên thần',
        labelEn: 'Angel',
    },
    {
        id: 'teddy-bear',
        labelVi: 'Gấu Teddy',
        labelEn: 'Teddy Bear',
    },
    {
        id: 'birthday',
        labelVi: 'Sinh nhật',
        labelEn: 'Birthday',
    },
    {
        id: 'first-birthday',
        labelVi: 'Sinh nhật 1 tuổi',
        labelEn: '1st Birthday',
    },
    {
        id: 'nature',
        labelVi: 'Thiên nhiên',
        labelEn: 'Nature',
    },
    {
        id: 'korean-minimalist',
        labelVi: 'Tối giản Hàn Quốc',
        labelEn: 'Korean Minimalist',
    },
    {
        id: 'vegetable-garden',
        labelVi: 'Vườn Rau Củ',
        labelEn: 'Vegetable Garden',
    },
    {
        id: 'baby-hedgehog',
        labelVi: 'Nhím con',
        labelEn: 'Baby hedgehog',
    },
    {
        id: 'safari',
        labelVi: 'Safari',
        labelEn: 'Safari',
    },
];

interface BabyStudioOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
    referenceImage?: string | null;
    onReferenceImageChange?: (image: string | null) => void;
}

export default function BabyStudioOptions({
    prompt,
    onPromptChange,
    referenceImage: externalReferenceImage,
    onReferenceImageChange,
}: BabyStudioOptionsProps) {
    const locale = useLocale();
    const [isTextExpanded, setIsTextExpanded] = useState(true);
    const [isConceptExpanded, setIsConceptExpanded] = useState(true);
    const [isSampleImageExpanded, setIsSampleImageExpanded] = useState(true);
    const [selectedGender, setSelectedGender] = useState<'boy' | 'girl'>('boy');
    const [selectedConcept, setSelectedConcept] = useState<string | null>('boy');

    // State for dynamic quick actions
    const [boyConceptActions, setBoyConceptActions] = useState<QuickAction[]>([]);
    const [girlConceptActions, setGirlConceptActions] = useState<QuickAction[]>([]);
    const [loadingActions, setLoadingActions] = useState(true);

    // Internal state for reference image if not controlled
    const [internalReferenceImage, setInternalReferenceImage] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // Use controlled or uncontrolled state
    const referenceImage = externalReferenceImage !== undefined ? externalReferenceImage : internalReferenceImage;

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Fetch quick actions for concepts (separate for boy and girl)
    useEffect(() => {
        const loadQuickActions = async () => {
            try {
                setLoadingActions(true);
                const [boyResult, girlResult] = await Promise.allSettled([
                    aiService.getQuickActions({ category: 'babyStudio', component: 'concepts-boy' }),
                    aiService.getQuickActions({ category: 'babyStudio', component: 'concepts-girl' }),
                ]);
                
                if (boyResult.status === 'fulfilled' && boyResult.value?.data?.data && Array.isArray(boyResult.value.data.data)) {
                    setBoyConceptActions(boyResult.value.data.data);
                }
                
                if (girlResult.status === 'fulfilled' && girlResult.value?.data?.data && Array.isArray(girlResult.value.data.data)) {
                    setGirlConceptActions(girlResult.value.data.data);
                }
            } catch (error) {
                console.error('Error loading quick actions:', error);
            } finally {
                setLoadingActions(false);
            }
        };

        loadQuickActions();
    }, []);

    // Build concepts from quick actions with fallback
    const boyConcepts = useMemo(() => {
        if (boyConceptActions.length > 0) {
            return boyConceptActions.map(action => ({
                id: action.id,
                labelVi: action.labelVi,
                labelEn: action.labelEn,
            }));
        }
        return BOY_CONCEPTS;
    }, [boyConceptActions]);

    const girlConcepts = useMemo(() => {
        if (girlConceptActions.length > 0) {
            return girlConceptActions.map(action => ({
                id: action.id,
                labelVi: action.labelVi,
                labelEn: action.labelEn,
            }));
        }
        return GIRL_CONCEPTS;
    }, [girlConceptActions]);

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Handle clear prompt
    const handleClearPrompt = () => {
        setSelectedConcept(null);
        onPromptChange('');
    };

    // Handle manual text change
    const handleTextChange = (text: string) => {
        onPromptChange(text);
    };

    // Auto-analyze image when uploaded
    const analyzeImage = async (imageBase64: string) => {
        setIsAnalyzing(true);
        
        try {
            const analysisPrompt = getLabel(
                'Mô tả ngắn gọn concept/chủ đề phù hợp cho ảnh bé trong ảnh này. Chỉ mô tả phong cách, trang phục, bối cảnh, màu sắc chủ đạo. Ví dụ: "concept sinh nhật với tông màu hồng pastel" hoặc "phong cách hoàng tử nhỏ với áo vest". Trả lời bằng tiếng Việt, ngắn gọn trong 1-2 câu.',
                'Briefly describe a suitable concept/theme for the baby photo. Only describe style, outfit, setting, dominant colors. Example: "birthday concept with pastel pink tones" or "little prince style with vest suit". Reply in English, brief in 1-2 sentences.'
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
                toast.success(getLabel('Đã tự động thêm mô tả từ ảnh mẫu', 'Auto-added description from sample image'));
            }
        } catch (error) {
            console.error('Image analysis error:', error);
            // Silent fail, user can still manually describe
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Handle reference image upload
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
            
            // Auto-analyze the image
            await analyzeImage(base64);
        };
        reader.readAsDataURL(file);

        // Reset input to allow re-selecting same file
        event.target.value = '';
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

    // Get current concepts based on selected gender
    const getCurrentConcepts = () => {
        return selectedGender === 'girl' ? girlConcepts : boyConcepts;
    };

    // Initialize default prompt on mount if prompt is empty
    useEffect(() => {
        if (!prompt.trim() && selectedConcept === 'boy' && !loadingActions) {
            const boyConcept = boyConcepts.find(opt => opt.id === 'boy');
            if (boyConcept) {
                onPromptChange(getLabel(boyConcept.labelVi, boyConcept.labelEn));
            }
        }
    }, [loadingActions, boyConcepts]); // Run when concepts are loaded

    // Handle gender selection (Boy or Girl)
    const handleGenderSelect = (genderId: 'boy' | 'girl') => {
        setSelectedGender(genderId);
        setSelectedConcept(genderId);
        
        // Directly set the prompt based on gender, without relying on finding it in concepts list
        const genderLabel = genderId === 'boy' 
            ? getLabel('Bé trai', 'Boy')
            : getLabel('Bé gái', 'Girl');
        onPromptChange(genderLabel);
    };

    // Handle concept selection
    const handleConceptSelect = (conceptId: string, fromGender?: 'boy' | 'girl') => {
        // If selecting gender (boy/girl), switch gender and show corresponding concepts
        if (conceptId === 'boy' || conceptId === 'girl') {
            handleGenderSelect(conceptId as 'boy' | 'girl');
            return;
        }

        // Determine which gender this concept belongs to
        let conceptGender: 'boy' | 'girl' = selectedGender;
        if (fromGender) {
            conceptGender = fromGender;
        } else {
            // Check which list contains this concept
            const inBoyList = boyConcepts.some(c => c.id === conceptId);
            const inGirlList = girlConcepts.some(c => c.id === conceptId);
            if (inBoyList && !inGirlList) {
                conceptGender = 'boy';
            } else if (inGirlList && !inBoyList) {
                conceptGender = 'girl';
            }
        }

        if (selectedConcept === conceptId && selectedGender === conceptGender) {
            // Deselect if clicking the same concept
            setSelectedConcept(null);
            onPromptChange('');
        } else {
            const conceptList = conceptGender === 'girl' ? girlConcepts : boyConcepts;
            const concept = conceptList.find(opt => opt.id === conceptId);
            if (concept) {
                setSelectedGender(conceptGender);
                setSelectedConcept(conceptId);
                const conceptText = getLabel(concept.labelVi, concept.labelEn);
                onPromptChange(conceptText);
            }
        }
    };

    // Sync selected concept with prompt when prompt changes externally
    useEffect(() => {
        if (!prompt.trim() || loadingActions) {
            return;
        }
        
        const promptLower = prompt.toLowerCase();
        // Check all concepts from both boy and girl lists
        const allConcepts = [...boyConcepts, ...girlConcepts];
        let matchedConceptId: string | null = null;
        
        for (const concept of allConcepts) {
            const labelVi = concept.labelVi.toLowerCase();
            const labelEn = concept.labelEn.toLowerCase();
            if (promptLower.includes(labelVi) || promptLower.includes(labelEn) || 
                labelVi.includes(promptLower) || labelEn.includes(promptLower)) {
                matchedConceptId = concept.id;
                
                // Update gender if concept is boy or girl
                if (concept.id === 'boy') {
                    setSelectedGender('boy');
                } else if (concept.id === 'girl') {
                    setSelectedGender('girl');
                }
                break;
            }
        }
        
        if (matchedConceptId && matchedConceptId !== selectedConcept) {
            setSelectedConcept(matchedConceptId);
        }
    }, [prompt, locale, boyConcepts, girlConcepts, loadingActions, selectedConcept]);

    // Filter out gender buttons (boy/girl) from concepts since gender is already selected above
    const filteredBoyConcepts = boyConcepts.filter(concept => concept.id !== 'boy' && concept.id !== 'girl');
    const filteredGirlConcepts = girlConcepts.filter(concept => concept.id !== 'boy' && concept.id !== 'girl');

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
                        {getLabel('Ảnh mẫu (Kéo thả vào đây)', 'Sample Image (Drag and drop here)')}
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
                                    alt="Sample"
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

            {/* Concept Selection Section */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
                <button
                    onClick={() => setIsConceptExpanded(!isConceptExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 text-white hover:bg-gray-800 transition-colors"
                >
                    <span className="font-medium">
                        {getLabel('Chọn Concept', 'Choose Concept')}
                    </span>
                    {isConceptExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                    ) : (
                        <ChevronDown className="w-5 h-5" />
                    )}
                </button>
                {isConceptExpanded && (
                    <div className="p-4 space-y-4">
                        {loadingActions ? (
                            <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                <span className="ml-2 text-gray-400 text-sm">
                                    {getLabel('Đang tải...', 'Loading...')}
                                </span>
                            </div>
                        ) : (
                            <>
                                {/* Gender Selection Buttons */}
                                <div className="space-y-2">
                                    <label className="block text-gray-400 text-xs font-medium mb-2 uppercase">
                                        {getLabel('Chọn giới tính', 'Select Gender')}
                                    </label>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleGenderSelect('boy')}
                                            className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                                selectedGender === 'boy'
                                                    ? 'bg-red-600 text-white'
                                                    : 'bg-gray-800 text-white hover:bg-gray-700'
                                            }`}
                                        >
                                            {getLabel('Bé trai', 'Boy')}
                                        </button>
                                        <button
                                            onClick={() => handleGenderSelect('girl')}
                                            className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                                selectedGender === 'girl'
                                                    ? 'bg-red-600 text-white'
                                                    : 'bg-gray-800 text-white hover:bg-gray-700'
                                            }`}
                                        >
                                            {getLabel('Bé gái', 'Girl')}
                                        </button>
                                    </div>
                                </div>

                                {/* Concepts for Selected Gender */}
                                {selectedGender === 'boy' ? (
                                    <div className="space-y-2">
                                        {filteredBoyConcepts.length > 0 ? (
                                            <div className="grid grid-cols-2 gap-2">
                                                {filteredBoyConcepts.map((concept) => {
                                                    const isSelected = selectedConcept === concept.id && selectedGender === 'boy';
                                                    return (
                                                        <button
                                                            key={`boy-${concept.id}`}
                                                            onClick={() => handleConceptSelect(concept.id, 'boy')}
                                                            className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${
                                                                isSelected
                                                                    ? 'bg-red-600 text-white'
                                                                    : 'bg-gray-800 text-white hover:bg-gray-700'
                                                            }`}
                                                        >
                                                            {getLabel(concept.labelVi, concept.labelEn)}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="text-center py-4 text-gray-400 text-sm">
                                                {getLabel('Chưa có concept nào', 'No concepts available')}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {filteredGirlConcepts.length > 0 ? (
                                            <div className="grid grid-cols-2 gap-2">
                                                {filteredGirlConcepts.map((concept) => {
                                                    const isSelected = selectedConcept === concept.id && selectedGender === 'girl';
                                                    return (
                                                        <button
                                                            key={`girl-${concept.id}`}
                                                            onClick={() => handleConceptSelect(concept.id, 'girl')}
                                                            className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${
                                                                isSelected
                                                                    ? 'bg-red-600 text-white'
                                                                    : 'bg-gray-800 text-white hover:bg-gray-700'
                                                            }`}
                                                        >
                                                            {getLabel(concept.labelVi, concept.labelEn)}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="text-center py-4 text-gray-400 text-sm">
                                                {getLabel('Chưa có concept nào', 'No concepts available')}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
