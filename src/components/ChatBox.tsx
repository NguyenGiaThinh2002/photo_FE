/**
 * ChatBox Component
 * Chat interface với AI
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Bot, User, RotateCcw, Trash2 } from 'lucide-react';
import { cn, formatRelativeTime } from '@/utils/helpers';
import { ChatMessage } from '@/types';

interface ChatBoxProps {
    messages: ChatMessage[];
    onSend: (message: string) => Promise<void>;
    onClear?: () => void;
    isLoading?: boolean;
    placeholder?: string;
    disabled?: boolean;
}

export function ChatBox({
    messages,
    onSend,
    onClear,
    isLoading = false,
    placeholder = 'Nhập tin nhắn...',
    disabled = false,
}: ChatBoxProps) {
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Auto scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Auto resize textarea
    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.style.height = 'auto';
            inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 200)}px`;
        }
    }, [input]);

    // Auto focus khi loading kết thúc
    useEffect(() => {
        if (!isLoading && !disabled) {
            inputRef.current?.focus();
        }
    }, [isLoading, disabled]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading || disabled) return;

        const message = input.trim();
        setInput('');

        // Focus ngay lập tức sau khi clear input
        inputRef.current?.focus();

        await onSend(message);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e as any);
        }
    };

    return (
        <div className="flex h-full flex-col bg-white">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-dark-200 p-4">
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100">
                        <Bot className="h-5 w-5 text-brand-500" />
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-dark-900">AI Assistant</h3>
                        <p className="text-xs text-dark-500">Powered by Gemini</p>
                    </div>
                </div>
                {onClear && messages.length > 0 && (
                    <button
                        onClick={onClear}
                        className="rounded-lg p-2 text-dark-400 hover:bg-dark-100 hover:text-dark-600"
                        title="Xóa cuộc hội thoại"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                        <Bot className="h-12 w-12 text-dark-300" />
                        <h3 className="mt-4 text-lg font-medium text-dark-700">
                            Bắt đầu cuộc trò chuyện
                        </h3>
                        <p className="mt-1 text-sm text-dark-500">
                            Gửi tin nhắn để bắt đầu chat với AI
                        </p>
                    </div>
                ) : (
                    messages.map((message, index) => (
                        <MessageBubble key={index} message={message} />
                    ))
                )}

                {/* Loading indicator */}
                {isLoading && (
                    <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-100">
                            <Bot className="h-5 w-5 text-brand-500" />
                        </div>
                        <div className="flex items-center gap-2 rounded-2xl rounded-tl-none bg-dark-100 px-4 py-3">
                            <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                            <span className="text-sm text-dark-600">Đang suy nghĩ...</span>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="border-t border-dark-200 p-4">
                <div className="flex items-end gap-2">
                    <div className="flex-1 rounded-xl border border-dark-200 bg-dark-50 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
                        <textarea
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={placeholder}
                            disabled={disabled || isLoading}
                            rows={1}
                            className="w-full resize-none bg-transparent px-4 py-3 text-sm text-dark-900 placeholder-dark-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={!input.trim() || isLoading || disabled}
                        className={cn(
                            'flex h-11 w-11 items-center justify-center rounded-xl transition-colors',
                            input.trim() && !isLoading && !disabled
                                ? 'bg-brand-500 text-white hover:bg-brand-600'
                                : 'bg-dark-100 text-dark-400'
                        )}
                    >
                        {isLoading ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <Send className="h-5 w-5" />
                        )}
                    </button>
                </div>
                <p className="mt-2 text-xs text-dark-400">
                    Nhấn Enter để gửi, Shift + Enter để xuống dòng
                </p>
            </form>
        </div>
    );
}

/**
 * Message Bubble
 */
interface MessageBubbleProps {
    message: ChatMessage;
}

function MessageBubble({ message }: MessageBubbleProps) {
    const isUser = message.role === 'user';

    return (
        <div className={cn('flex items-start gap-3', isUser && 'flex-row-reverse')}>
            {/* Avatar */}
            <div
                className={cn(
                    'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full',
                    isUser ? 'bg-brand-500' : 'bg-brand-100'
                )}
            >
                {isUser ? (
                    <User className="h-5 w-5 text-white" />
                ) : (
                    <Bot className="h-5 w-5 text-brand-500" />
                )}
            </div>

            {/* Message */}
            <div
                className={cn(
                    'max-w-[75%] rounded-2xl px-4 py-3',
                    isUser
                        ? 'rounded-tr-none bg-brand-500 text-white'
                        : 'rounded-tl-none bg-dark-100 text-dark-900'
                )}
            >
                <div className="whitespace-pre-wrap text-sm">{message.content}</div>
                <p
                    className={cn(
                        'mt-1 text-xs',
                        isUser ? 'text-brand-200' : 'text-dark-400'
                    )}
                >
                    {formatRelativeTime(message.timestamp)}
                </p>
            </div>
        </div>
    );
}

export default ChatBox;
