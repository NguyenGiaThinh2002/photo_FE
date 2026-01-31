/**
 * Voice Input Button Component
 * Reusable microphone button with speech recognition
 */

'use client';

import { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';
import { useLocale } from 'next-intl';
import toast from 'react-hot-toast';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';

interface VoiceInputButtonProps {
    onTranscript: (text: string) => void;
    currentValue?: string;
    className?: string;
}

export default function VoiceInputButton({
    onTranscript,
    currentValue = '',
    className = '',
}: VoiceInputButtonProps) {
    const locale = useLocale();
    
    // Use ref to always have access to latest currentValue
    const currentValueRef = useRef(currentValue);
    useEffect(() => {
        currentValueRef.current = currentValue;
    }, [currentValue]);

    const getLabel = (vi: string, en: string) => (locale === 'vi' ? vi : en);

    const handleResult = (transcript: string) => {
        // Use ref to get latest currentValue
        const current = currentValueRef.current;
        const newValue = current.trim()
            ? `${current.trim()}, ${transcript.trim()}`
            : transcript.trim();
        onTranscript(newValue);
        toast.success(getLabel('Đã thêm văn bản từ giọng nói', 'Voice text added'));
    };

    const handleError = (error: string) => {
        const errorMessages: Record<string, { vi: string; en: string }> = {
            'No speech detected': { vi: 'Không phát hiện giọng nói', en: 'No speech detected' },
            'No microphone found': { vi: 'Không tìm thấy microphone', en: 'No microphone found' },
            'Microphone permission denied': { vi: 'Quyền truy cập microphone bị từ chối', en: 'Microphone permission denied' },
            'Network error': { vi: 'Lỗi mạng', en: 'Network error' },
        };
        
        const message = errorMessages[error] || { vi: error, en: error };
        toast.error(getLabel(message.vi, message.en));
    };

    const {
        isListening,
        isSupported,
        startListening,
        stopListening,
    } = useSpeechRecognition({
        language: locale === 'vi' ? 'vi-VN' : 'en-US',
        continuous: true,  // Keep listening until manually stopped
        onResult: handleResult,
        onError: handleError,
    });

    const handleClick = () => {
        if (!isSupported) {
            toast.error(getLabel(
                'Trình duyệt không hỗ trợ nhận dạng giọng nói',
                'Browser does not support speech recognition'
            ));
            return;
        }

        if (isListening) {
            stopListening();
            toast(getLabel('Đã dừng lắng nghe', 'Stopped listening'), {
                icon: '🛑',
                duration: 2000,
            });
        } else {
            startListening();
            toast(getLabel('Đang lắng nghe... Nhấp lại để dừng', 'Listening... Click again to stop'), {
                icon: '🎤',
                duration: 4000,
            });
        }
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (isListening) {
                stopListening();
            }
        };
    }, [isListening, stopListening]);

    return (
        <button
            type="button"
            onClick={handleClick}
            className={`p-1 transition-colors ${
                isListening
                    ? 'text-red-500 animate-pulse'
                    : 'text-gray-400 hover:text-gray-600'
            } ${className}`}
            title={getLabel(
                isListening ? 'Nhấp để dừng' : 'Nhập bằng giọng nói',
                isListening ? 'Click to stop' : 'Voice input'
            )}
        >
            <Mic className="w-5 h-5" />
        </button>
    );
}
