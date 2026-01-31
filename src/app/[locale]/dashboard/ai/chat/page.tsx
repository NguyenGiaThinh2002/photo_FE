/**
 * AI Chat Page
 * Trang chat với AI - Hỗ trợ temporary chat và lưu cuộc trò chuyện
 */

'use client';

import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    Plus,
    History,
    Send,
    Loader2,
    Trash2,
    Save,
    MessageSquare,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
    Zap,
    Search,
    PenLine,
    Square,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { aiService } from '@/services';
import { ChatMessage, ChatSession } from '@/types';
import { Button, Loading, AIModelSelector, Dialog } from '@/components';
import { formatRelativeTime } from '@/utils/helpers';
import { cn } from '@/utils/helpers';
import { useUsage } from '@/contexts';

// Chat quota type
interface ChatQuota {
    hasQuota: boolean;
    used: number;
    limit: number;
    remaining: number;
    isUnlimited: boolean;
}

export default function ChatPage() {
    const t = useTranslations();
    const router = useRouter();
    const searchParams = useSearchParams();
    const sessionId = searchParams.get('session');

    // Global usage context
    const { decrementChatUsage, refreshUsage } = useUsage();

    // Sessions state
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [currentSession, setCurrentSession] = useState<ChatSession | null>(null);

    // Chat state
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Abort controller để dừng stream
    const abortControllerRef = useRef<AbortController | null>(null);

    // Chat quota state
    const [chatQuota, setChatQuota] = useState<ChatQuota | null>(null);
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);

    // Dialog states
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [unsavedDialogOpen, setUnsavedDialogOpen] = useState(false);
    const [sessionToDelete, setSessionToDelete] = useState<ChatSession | null>(null);

    // UI state
    const [showSidebar, setShowSidebar] = useState(true);
    const [selectedModel, setSelectedModel] = useState<string>('gemini-2.0-flash');
    const [isUnsaved, setIsUnsaved] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Load sessions and chat quota on mount
    useEffect(() => {
        loadSessions();
        loadChatQuota();
    }, []);

    // Cleanup: abort stream khi component unmount
    useEffect(() => {
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []);

    // Load session from URL
    useEffect(() => {
        if (sessionId) {
            loadSessionById(sessionId);
        }
    }, [sessionId]);

    // Scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const loadChatQuota = async () => {
        try {
            const data = await aiService.getChatQuota();
            setChatQuota(data.chatQuota);
        } catch (error) {
            console.error('Failed to load chat quota:', error);
        }
    };

    const loadSessions = async () => {
        try {
            setIsLoading(true);
            const response = await aiService.getSessions();
            // API trả về { success: true, data: { sessions, pagination } }
            const sessions = response?.data?.sessions || [];
            setSessions(sessions);
        } catch (error) {
            console.error('Failed to load sessions:', error);
            setSessions([]);
        } finally {
            setIsLoading(false);
        }
    };

    // Load session by ID (với messages đầy đủ)
    const loadSessionById = async (id: string) => {
        try {
            setIsLoading(true);
            const response = await aiService.getSession(id);
            const session = response?.data?.session;
            if (session) {
                setCurrentSession(session);
                setMessages(session.messages || []);
                setSelectedModel(session.model || 'gemini-2.0-flash');
                setIsUnsaved(false);
            }
        } catch (error) {
            console.error('Failed to load session:', error);
            toast.error(t('chat.loadSessionError'));
            // Redirect to chat page without session
            router.push('/dashboard/ai/chat');
        } finally {
            setIsLoading(false);
        }
    };

    const loadSession = (session: ChatSession) => {
        // Nếu session đã có messages, sử dụng luôn
        if (session.messages && session.messages.length > 0) {
            setCurrentSession(session);
            setMessages(session.messages);
            setSelectedModel(session.model || 'gemini-2.0-flash');
            setIsUnsaved(false);
            router.push(`/dashboard/ai/chat?session=${session._id}`);
        } else {
            // Nếu không có messages, redirect và để useEffect load
            router.push(`/dashboard/ai/chat?session=${session._id}`);
        }
    };

    const startNewChat = () => {
        // Kiểm tra nếu có tin nhắn chưa lưu
        if (isUnsaved && messages.length > 0) {
            setUnsavedDialogOpen(true);
            return;
        }

        proceedToNewChat();
    };

    const proceedToNewChat = () => {
        setCurrentSession(null);
        setMessages([]);
        setIsUnsaved(false);
        router.push('/dashboard/ai/chat');
        inputRef.current?.focus();
    };

    // Dừng stream đang chạy
    const stopStream = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
            setIsSending(false);
        }
    };

    const sendMessage = async () => {
        // Nếu đang gửi, dừng stream
        if (isSending) {
            stopStream();
            return;
        }

        if (!input.trim()) return;

        // Kiểm tra quota trước khi gửi
        if (chatQuota && !chatQuota.hasQuota) {
            setShowUpgradeModal(true);
            toast.error(t('chat.quota.exceeded'));
            return;
        }

        const userMessage: ChatMessage = {
            role: 'user',
            content: input.trim(),
            timestamp: new Date().toISOString(),
        };

        // Thêm message và clear input
        const currentMessages = [...messages, userMessage];
        setMessages(currentMessages);
        setInput('');
        setIsSending(true);

        // Tạo abort controller mới
        abortControllerRef.current = new AbortController();

        // Thêm placeholder message cho assistant (sẽ update real-time)
        const placeholderAssistant: ChatMessage = {
            role: 'assistant',
            content: '',
            timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, placeholderAssistant]);

        try {
            // Gửi request với streaming
            await aiService.sendMessageStream(
                {
                    sessionId: currentSession?._id,
                    message: userMessage.content,
                    model: selectedModel as any,
                    history: !currentSession ? messages.map(m => ({ role: m.role, content: m.content })) : undefined,
                    autoSave: true,
                },
                // onChunk - cập nhật nội dung real-time (từng ký tự)
                (char) => {
                    setMessages((prev) => {
                        const newMessages = [...prev];
                        const lastMsg = newMessages[newMessages.length - 1];
                        if (lastMsg?.role === 'assistant') {
                            newMessages[newMessages.length - 1] = {
                                ...lastMsg,
                                content: (lastMsg.content || '') + char
                            };
                        }
                        return newMessages;
                    });
                },
                // onDone - hoàn thành
                (response) => {
                    setIsSending(false);
                    abortControllerRef.current = null;

                    const assistantMessage: ChatMessage = {
                        role: 'assistant',
                        content: response.data?.response || '',
                        timestamp: new Date().toISOString(),
                    };

                    // Cập nhật message cuối cùng với nội dung đầy đủ
                    setMessages((prev) => {
                        const newMessages = [...prev];
                        newMessages[newMessages.length - 1] = assistantMessage;
                        return newMessages;
                    });

                    // Cập nhật chat quota từ response
                    if (response.chatQuota) {
                        setChatQuota(response.chatQuota);
                        decrementChatUsage(1);
                    } else {
                        refreshUsage();
                    }

                    // Luôn cập nhật sidebar khi có session mới
                    const sessionId = response.data?.sessionId;
                    const isNewSession = response.data?.isNewSession;

                    if (sessionId) {
                        const newSession: ChatSession = {
                            _id: sessionId,
                            userId: '',
                            title: response.data?.session?.title || userMessage.content.substring(0, 50),
                            model: selectedModel,
                            messages: [userMessage, assistantMessage],
                            totalTokens: response.data?.tokensUsed || 0,
                            status: 'active',
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                        };

                        if (isNewSession) {
                            // Thêm session mới vào đầu danh sách sidebar
                            setSessions((prev) => {
                                const exists = prev.some(s => s._id === sessionId);
                                if (exists) {
                                    return prev.map(s => s._id === sessionId ? newSession : s);
                                }
                                return [newSession, ...prev];
                            });
                            setCurrentSession(newSession);
                            setIsUnsaved(false);

                            // Cập nhật URL với session ID mới
                            router.push(`/dashboard/ai/chat?session=${sessionId}`, { scroll: false });
                        } else if (currentSession) {
                            // Cập nhật session hiện tại trong sidebar
                            setSessions((prev) =>
                                prev.map((s) =>
                                    s._id === currentSession._id
                                        ? { ...s, updatedAt: new Date().toISOString() }
                                        : s
                                )
                            );
                        }
                    }

                    // Focus vào input để tiếp tục chat
                    setTimeout(() => {
                        inputRef.current?.focus();
                    }, 100);
                },
                // onError
                (error) => {
                    console.error('Stream error:', error);
                    setIsSending(false);
                    abortControllerRef.current = null;

                    // Nếu bị abort, giữ lại nội dung đã stream nếu có
                    if (error.name === 'AbortError' || error.message?.includes('abort')) {
                        setMessages((prev) => {
                            const lastMsg = prev[prev.length - 1];
                            // Nếu assistant message đã có content, giữ lại
                            if (lastMsg?.role === 'assistant' && lastMsg.content) {
                                return prev;
                            }
                            // Nếu chưa có content, xóa placeholder
                            return prev.slice(0, -1);
                        });
                        return;
                    }

                    // Lỗi thực sự - xóa cả user message và placeholder
                    setMessages((prev) => prev.slice(0, -2));

                    toast.error(error.message || t('chat.sendError'));
                    loadChatQuota();
                    refreshUsage();
                },
                5, // typingSpeed: 5ms per character
                abortControllerRef.current.signal // abort signal
            );
        } catch (error: any) {
            console.error('Send message error:', error);
            setIsSending(false);

            // Remove both messages on error
            setMessages((prev) => prev.slice(0, -2));

            const errorMessage = error.message || t('chat.sendError');
            toast.error(errorMessage);

            loadChatQuota();
            refreshUsage();
        }
    };

    const saveConversation = async () => {
        if (messages.length === 0) {
            toast.error(t('chat.noMessagesToSave'));
            return;
        }

        if (currentSession) {
            toast(t('chat.alreadySaved'), { icon: 'ℹ️' });
            return;
        }

        setIsSaving(true);
        try {
            const session = await aiService.saveConversation({
                model: selectedModel,
                messages: messages.map(m => ({
                    role: m.role,
                    content: m.content,
                    timestamp: m.timestamp,
                })),
            });

            // Thêm session mới vào đầu list
            setSessions((prev) => [session, ...prev]);
            setCurrentSession(session);
            setIsUnsaved(false);
            router.push(`/dashboard/ai/chat?session=${session._id}`);

            toast.success(t('chat.conversationSaved'));
        } catch (error: any) {
            console.error('Save conversation error:', error);
            toast.error(t('chat.saveFailed'));
        } finally {
            setIsSaving(false);
        }
    };

    const deleteSession = async (sessionToDelete: ChatSession, e: React.MouseEvent) => {
        e.stopPropagation();
        setSessionToDelete(sessionToDelete);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!sessionToDelete) return;

        try {
            await aiService.deleteSession(sessionToDelete._id);
            setSessions((prev) => prev.filter((s) => s._id !== sessionToDelete._id));

            // Nếu đang xem session bị xóa, clear chat
            if (currentSession?._id === sessionToDelete._id) {
                setCurrentSession(null);
                setMessages([]);
                router.push('/dashboard/ai/chat');
            }

            toast.success(t('chat.conversationDeleted'));
        } catch (error) {
            toast.error(t('chat.cannotDeleteConversation'));
        } finally {
            setSessionToDelete(null);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    return (
        <div className="flex h-[calc(100vh-4rem)] gap-0 p-0 relative">
            {/* Mobile Sidebar Overlay */}
            {showSidebar && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setShowSidebar(false)}
                />
            )}

            {/* Sessions Sidebar */}
            <div
                className={cn(
                    'flex w-72 flex-shrink-0 flex-col border-r border-dark-200 bg-white transition-all lg:relative',
                    showSidebar ? 'fixed inset-y-0 left-0 z-50 lg:static' : 'hidden lg:flex'
                )}
            >
                {/* Sidebar Header */}
                <div className="flex items-center justify-between border-b border-dark-100 p-4">
                    <div className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-dark-500" />
                        <span className="font-semibold text-dark-700 lg:hidden">
                            {t('chat.conversations')}
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={startNewChat} title={t('chat.newConversation')}>
                            <PenLine className="h-4 w-4" />
                        </Button>
                        {/* Close button for mobile */}
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setShowSidebar(false)}
                            className="lg:hidden"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Search Box */}
                <div className="p-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dark-400" />
                        <input
                            type="text"
                            placeholder={t('chat.searchConversations')}
                            className="w-full rounded-lg border border-dark-200 bg-dark-50 py-2 pl-9 pr-3 text-sm placeholder:text-dark-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        />
                    </div>
                </div>

                {/* Sessions List */}
                <div className="flex-1 overflow-y-auto px-2 pb-2">
                    {isLoading ? (
                        <div className="flex h-32 items-center justify-center">
                            <Loading />
                        </div>
                    ) : sessions && sessions.length > 0 ? (
                        <div className="space-y-1">
                            {sessions.map((session) => (
                                <div
                                    key={session._id}
                                    onClick={() => loadSession(session)}
                                    className={cn(
                                        'group relative w-full cursor-pointer rounded-lg p-3 text-left transition-colors hover:bg-dark-50',
                                        currentSession?._id === session._id && 'bg-brand-50 hover:bg-brand-100'
                                    )}
                                >
                                    <p className="truncate pr-8 text-sm font-medium text-dark-900">
                                        {session.title || t('chat.newChat')}
                                    </p>
                                    <p className="mt-1 text-xs text-dark-500">
                                        {formatRelativeTime(session.updatedAt)}
                                    </p>

                                    {/* Delete button */}
                                    <button
                                        onClick={(e) => deleteSession(session, e)}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 opacity-0 transition-opacity hover:bg-red-100 group-hover:opacity-100"
                                    >
                                        <Trash2 className="h-4 w-4 text-red-500" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex h-32 flex-col items-center justify-center text-center">
                            <MessageSquare className="h-8 w-8 text-dark-300" />
                            <p className="mt-2 text-sm text-dark-500">{t('chat.noMessages')}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex flex-1 flex-col bg-white">
                {/* Chat Header with Model Selector */}
                <div className="flex items-center justify-between border-b border-dark-100 px-3 py-2 lg:px-6 lg:py-3">
                    <div className="flex items-center gap-2 lg:gap-3">
                        {/* Mobile sidebar toggle */}
                        <button
                            onClick={() => setShowSidebar(!showSidebar)}
                            className="lg:hidden rounded p-1.5 hover:bg-dark-100"
                        >
                            <MessageSquare className="h-5 w-5 text-dark-500" />
                        </button>

                        {/* Model Selector */}
                        <AIModelSelector
                            type="chat"
                            selectedModel={selectedModel}
                            onSelectModel={setSelectedModel}
                            userTier="free"
                            disabled={isSending}
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Save Button */}
                        {!currentSession && messages.length > 0 && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={saveConversation}
                                disabled={isSaving}
                                className="gap-1"
                            >
                                {isSaving ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Save className="h-4 w-4" />
                                )}
                                <span className="hidden sm:inline">{t('chat.save')}</span>
                            </Button>
                        )}

                        {/* Delete Current Chat Button */}
                        {currentSession && (
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={(e) => deleteSession(currentSession, e)}
                                title={t('chat.deleteChat')}
                                className="text-red-500 hover:bg-red-50 hover:text-red-600"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto">
                    {messages.length > 0 ? (
                        <div className="mx-auto max-w-3xl space-y-4 p-3 lg:p-6">
                            {messages.map((message, idx) => (
                                <ChatBubble key={idx} message={message} />
                            ))}

                            {/* Typing indicator */}
                            {isSending && (
                                <div className="flex items-center gap-2 text-dark-500">
                                    <div className="flex space-x-1">
                                        <div className="h-2 w-2 animate-bounce rounded-full bg-dark-400" style={{ animationDelay: '0ms' }} />
                                        <div className="h-2 w-2 animate-bounce rounded-full bg-dark-400" style={{ animationDelay: '150ms' }} />
                                        <div className="h-2 w-2 animate-bounce rounded-full bg-dark-400" style={{ animationDelay: '300ms' }} />
                                    </div>
                                    <span className="text-sm">{t('chat.thinking')}</span>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    ) : (
                        <div className="flex h-full flex-col items-center justify-center px-3 lg:px-4">
                            <h2 className="text-xl font-semibold text-dark-900 md:text-2xl lg:text-3xl">
                                {t('chat.welcomeTitle')}
                            </h2>

                            {/* Input Area in Center */}
                            <div className="mt-8 w-full max-w-2xl">
                                {/* Thông báo hết quota */}
                                {chatQuota && !chatQuota.hasQuota && (
                                    <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3">
                                        <div className="flex items-center gap-2 text-red-700">
                                            <AlertCircle className="h-5 w-5" />
                                            <span className="text-sm font-medium">
                                                {t('chat.quotaExceededMessage', { used: chatQuota.used, limit: chatQuota.limit })}
                                            </span>
                                        </div>
                                        <Link href="/dashboard/billing">
                                            <Button size="sm" className="flex items-center gap-1.5">
                                                <Zap className="h-4 w-4" />
                                                {t('chat.upgrade')}
                                            </Button>
                                        </Link>
                                    </div>
                                )}

                                <div className="relative">
                                    <div className="flex items-center rounded-xl border border-dark-200 bg-white px-3 py-2 lg:px-4 lg:py-3 shadow-sm focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500">
                                        <Plus className="h-5 w-5 text-dark-400" />
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            value={input}
                                            onChange={(e) => setInput(e.target.value)}
                                            onKeyDown={handleKeyDown}
                                            placeholder={
                                                chatQuota && !chatQuota.hasQuota
                                                    ? t('chat.quotaExceededPlaceholder')
                                                    : t('chat.placeholder')
                                            }
                                            className="flex-1 bg-transparent px-3 text-sm focus:outline-none disabled:cursor-not-allowed"
                                            disabled={isSending || (chatQuota ? !chatQuota.hasQuota : false)}
                                        />
                                        <button
                                            onClick={sendMessage}
                                            disabled={!input.trim() && !isSending}
                                            className={cn(
                                                "rounded-lg p-2 transition-colors",
                                                isSending
                                                    ? "bg-red-100 text-red-600 hover:bg-red-200"
                                                    : "bg-dark-100 text-dark-500 hover:bg-dark-200 disabled:cursor-not-allowed disabled:opacity-50"
                                            )}
                                        >
                                            {isSending ? (
                                                <Square className="h-5 w-5 fill-current" />
                                            ) : (
                                                <Send className="h-5 w-5" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Suggestion Chips */}
                                <div className="mt-4 hidden sm:flex flex-wrap justify-center gap-3 lg:mt-6">
                                    <SuggestionChip onClick={() => setInput(t('chat.suggestions.explainAI'))}>
                                        🤖 {t('chat.suggestions.explainAI')}
                                    </SuggestionChip>
                                    <SuggestionChip onClick={() => setInput(t('chat.suggestions.writePoem'))}>
                                        ✍️ {t('chat.suggestions.writePoem')}
                                    </SuggestionChip>
                                    <SuggestionChip onClick={() => setInput(t('chat.suggestions.startupIdeas'))}>
                                        💡 {t('chat.suggestions.startupIdeas')}
                                    </SuggestionChip>
                                </div>

                                {/* Quota info */}
                                {chatQuota && (
                                    <div className="mt-4 text-center text-xs text-dark-400">
                                        {chatQuota.isUnlimited
                                            ? t('chat.unlimitedLabel')
                                            : t('chat.chatCount', { used: chatQuota.used, limit: chatQuota.limit, remaining: chatQuota.remaining })
                                        }
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Input Area - Only show when there are messages */}
                {messages.length > 0 && (
                    <div className="border-t border-dark-100 p-3 lg:p-6">
                        {/* Thông báo hết quota */}
                        {chatQuota && !chatQuota.hasQuota && (
                            <div className="mx-auto mb-3 flex max-w-3xl items-center justify-between rounded-lg bg-red-50 p-3">
                                <div className="flex items-center gap-2 text-red-700">
                                    <AlertCircle className="h-5 w-5" />
                                    <span className="text-sm font-medium">
                                        {t('chat.quotaExceededMessage', { used: chatQuota.used, limit: chatQuota.limit })}
                                    </span>
                                </div>
                                <Link href="/dashboard/billing">
                                    <Button size="sm" className="flex items-center gap-1.5">
                                        <Zap className="h-4 w-4" />
                                        {t('chat.upgrade')}
                                    </Button>
                                </Link>
                            </div>
                        )}

                        <div className="mx-auto max-w-3xl">
                            <div className="flex items-center rounded-xl border border-dark-200 bg-white px-3 py-2 lg:px-4 lg:py-3 shadow-sm focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500">
                                <Plus className="h-5 w-5 text-dark-400" />
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder={
                                        chatQuota && !chatQuota.hasQuota
                                            ? t('chat.quotaExceededPlaceholder')
                                            : t('chat.placeholder')
                                    }
                                    className="flex-1 bg-transparent px-3 text-sm focus:outline-none disabled:cursor-not-allowed"
                                    disabled={isSending || (chatQuota ? !chatQuota.hasQuota : false)}
                                />
                                <button
                                    onClick={sendMessage}
                                    disabled={!input.trim() && !isSending}
                                    className={cn(
                                        "rounded-lg p-2 transition-colors",
                                        isSending
                                            ? "bg-red-100 text-red-600 hover:bg-red-200"
                                            : "bg-dark-100 text-dark-500 hover:bg-dark-200 disabled:cursor-not-allowed disabled:opacity-50"
                                    )}
                                >
                                    {isSending ? (
                                        <Square className="h-5 w-5 fill-current" />
                                    ) : (
                                        <Send className="h-5 w-5" />
                                    )}
                                </button>
                            </div>
                            <div className="mt-2 flex items-center justify-between text-xs text-dark-400">
                                <span>{t('chat.modelLabel')}: {selectedModel} • {currentSession ? t('chat.saved') : t('chat.notSaved')}</span>
                                {chatQuota && (
                                    <span className={cn(
                                        'font-medium',
                                        chatQuota.isUnlimited
                                            ? 'text-green-600'
                                            : chatQuota.remaining <= 5
                                                ? 'text-red-600'
                                                : chatQuota.remaining <= 20
                                                    ? 'text-yellow-600'
                                                    : 'text-dark-500'
                                    )}>
                                        {chatQuota.isUnlimited
                                            ? t('chat.unlimitedLabel')
                                            : t('chat.chatCount', { used: chatQuota.used, limit: chatQuota.limit, remaining: chatQuota.remaining })
                                        }
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Delete Confirmation Dialog */}
            <Dialog
                isOpen={deleteDialogOpen}
                onClose={() => setDeleteDialogOpen(false)}
                onConfirm={handleDeleteConfirm}
                title={t('chat.deleteChat')}
                description={t('chat.deleteConfirm')}
                confirmText={t('common.delete')}
                cancelText={t('common.cancel')}
                variant="danger"
            />

            {/* Unsaved Changes Dialog */}
            <Dialog
                isOpen={unsavedDialogOpen}
                onClose={() => setUnsavedDialogOpen(false)}
                onConfirm={proceedToNewChat}
                title={t('chat.unsavedWarning')}
                description={t('chat.unsavedDescription')}
                confirmText={t('common.continue')}
                cancelText={t('common.cancel')}
                variant="default"
            />
        </div>
    );
}

// Chat Bubble Component
function ChatBubble({ message }: { message: ChatMessage }) {
    const isUser = message.role === 'user';
    const locale = useLocale();

    return (
        <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
            <div
                className={cn(
                    'rounded-2xl px-3 py-2 lg:px-4 lg:py-3',
                    isUser
                        ? 'max-w-[85%] lg:max-w-[80%] bg-brand-500 text-white'
                        : 'max-w-[95%] bg-dark-100 text-dark-900'
                )}
            >
                {isUser ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed break-words">{message.content}</p>
                ) : (
                    <div className="prose prose-sm max-w-none text-dark-900 prose-headings:text-dark-900 prose-headings:font-semibold prose-headings:mt-3 prose-headings:mb-2 prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-code:bg-dark-200 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-dark-800 prose-code:text-xs prose-code:before:content-none prose-code:after:content-none prose-pre:bg-dark-800 prose-pre:text-dark-100 prose-pre:text-xs prose-pre:overflow-x-auto prose-strong:text-dark-900 prose-a:text-brand-600 prose-a:break-words">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.content}
                        </ReactMarkdown>
                    </div>
                )}
                {message.timestamp && (
                    <p className={cn(
                        'mt-1 text-right text-xs',
                        isUser ? 'text-primary-200' : 'text-dark-400'
                    )}>
                        {new Date(message.timestamp).toLocaleTimeString(locale === 'vi' ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                )}
            </div>
        </div>
    );
}

// Suggestion Chip Component
function SuggestionChip({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="rounded-full border border-dark-200 bg-white px-3 py-1.5 text-xs text-dark-700 transition-colors hover:border-primary-300 hover:bg-brand-50"
        >
            {children}
        </button>
    );
}
