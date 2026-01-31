/**
 * Background Replace Options Component
 * Component cho phần Thay nền với các tùy chọn
 */

'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { X, ChevronUp, ChevronDown } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';

interface BackgroundReplaceOptionsProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
}

export default function BackgroundReplaceOptions({
    prompt,
    onPromptChange,
}: BackgroundReplaceOptionsProps) {
    const locale = useLocale();
    const [isExpanded, setIsExpanded] = useState(true);

    // Get label helper
    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    // Handle clear prompt
    const handleClearPrompt = () => {
        onPromptChange('');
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
    );
}
