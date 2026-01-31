/**
 * Custom hook for speech recognition using Web Speech API
 */

import { useState, useCallback, useRef, useEffect } from 'react';

interface UseSpeechRecognitionOptions {
    language?: string;
    continuous?: boolean;
    interimResults?: boolean;
    onResult?: (transcript: string) => void;
    onError?: (error: string) => void;
}

interface UseSpeechRecognitionReturn {
    isListening: boolean;
    isSupported: boolean;
    startListening: () => void;
    stopListening: () => void;
    transcript: string;
}

// SpeechRecognition types for Web Speech API
interface SpeechRecognitionEvent extends Event {
    resultIndex: number;
    results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
    error: string;
    message: string;
}

interface SpeechRecognitionResultList {
    length: number;
    item(index: number): SpeechRecognitionResult;
    [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
    isFinal: boolean;
    length: number;
    item(index: number): SpeechRecognitionAlternative;
    [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
    transcript: string;
    confidence: number;
}

interface SpeechRecognitionInstance extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    maxAlternatives: number;
    onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
    onaudiostart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
    onspeechstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
    onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void) | null;
    onspeechend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
    onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => void) | null;
    onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
    start(): void;
    stop(): void;
    abort(): void;
}

interface SpeechRecognitionConstructor {
    new(): SpeechRecognitionInstance;
}

// Extend Window interface for SpeechRecognition
declare global {
    interface Window {
        SpeechRecognition: SpeechRecognitionConstructor;
        webkitSpeechRecognition: SpeechRecognitionConstructor;
    }
}

export function useSpeechRecognition({
    language = 'vi-VN',
    continuous = false,
    interimResults = true,
    onResult,
    onError,
}: UseSpeechRecognitionOptions = {}): UseSpeechRecognitionReturn {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [isSupported, setIsSupported] = useState(false);
    const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
    
    // Use refs to store callbacks to avoid stale closures
    const onResultRef = useRef(onResult);
    const onErrorRef = useRef(onError);

    // Keep refs updated with latest callbacks
    useEffect(() => {
        onResultRef.current = onResult;
    }, [onResult]);

    useEffect(() => {
        onErrorRef.current = onError;
    }, [onError]);

    // Initialize speech recognition once
    useEffect(() => {
        const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
        setIsSupported(!!SpeechRecognitionAPI);

        if (!SpeechRecognitionAPI) {
            console.warn('Speech Recognition API not supported in this browser');
            return;
        }

        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = continuous;
        recognition.interimResults = interimResults;
        recognition.lang = language;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            console.log('Speech recognition started');
        };

        recognition.onaudiostart = () => {
            console.log('Audio capture started');
        };

        recognition.onspeechstart = () => {
            console.log('Speech detected');
        };

        recognition.onresult = (event) => {
            console.log('Speech recognition result received:', event);
            
            let finalTranscript = '';
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                const transcriptText = result[0].transcript;
                console.log(`Result ${i}: "${transcriptText}", isFinal: ${result.isFinal}, confidence: ${result[0].confidence}`);
                
                if (result.isFinal) {
                    finalTranscript += transcriptText;
                } else {
                    interimTranscript += transcriptText;
                }
            }

            const currentTranscript = finalTranscript || interimTranscript;
            setTranscript(currentTranscript);

            // Call onResult for final transcripts
            if (finalTranscript) {
                console.log('Final transcript:', finalTranscript);
                if (onResultRef.current) {
                    onResultRef.current(finalTranscript);
                }
            }
        };

        recognition.onspeechend = () => {
            console.log('Speech ended');
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error, event);
            setIsListening(false);
            
            let errorMessage = 'Speech recognition error';
            switch (event.error) {
                case 'no-speech':
                    errorMessage = 'No speech detected';
                    break;
                case 'audio-capture':
                    errorMessage = 'No microphone found';
                    break;
                case 'not-allowed':
                    errorMessage = 'Microphone permission denied';
                    break;
                case 'network':
                    errorMessage = 'Network error';
                    break;
                case 'aborted':
                    errorMessage = 'Recognition aborted';
                    break;
            }
            
            if (onErrorRef.current) {
                onErrorRef.current(errorMessage);
            }
        };

        recognition.onend = () => {
            console.log('Speech recognition ended');
            setIsListening(false);
        };

        recognitionRef.current = recognition;

        return () => {
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.abort();
                } catch (e) {
                    // Ignore abort errors
                }
            }
        };
    }, [language, continuous, interimResults]);

    const startListening = useCallback(() => {
        if (recognitionRef.current && !isListening) {
            setTranscript('');
            try {
                recognitionRef.current.start();
                setIsListening(true);
                console.log('Started listening...');
            } catch (error) {
                console.error('Failed to start speech recognition:', error);
                // Handle case where recognition is already started
                if (error instanceof DOMException && error.name === 'InvalidStateError') {
                    try {
                        recognitionRef.current.stop();
                        setTimeout(() => {
                            recognitionRef.current?.start();
                            setIsListening(true);
                        }, 100);
                    } catch (e) {
                        console.error('Failed to restart:', e);
                    }
                }
            }
        }
    }, [isListening]);

    const stopListening = useCallback(() => {
        if (recognitionRef.current && isListening) {
            try {
                recognitionRef.current.stop();
            } catch (e) {
                // Ignore stop errors
            }
            setIsListening(false);
            console.log('Stopped listening');
        }
    }, [isListening]);

    return {
        isListening,
        isSupported,
        startListening,
        stopListening,
        transcript,
    };
}

export default useSpeechRecognition;
