/**
 * Chat History Page
 * Trang lịch sử chat
 */

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { MessageSquare, Search, Calendar, Trash2, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

import { historyService, aiService } from '@/services';
import { ChatSession } from '@/types';
import { Loading, Button, Input, Dialog } from '@/components';
import { formatRelativeTime, formatDate } from '@/utils/helpers';

export default function ChatHistoryPage() {
    const t = useTranslations();
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

    useEffect(() => {
        loadHistory();
    }, [page]);

    const loadHistory = async () => {
        try {
            setLoading(true);
            const data = await historyService.getChatHistory({ page, limit: 20 });

            if (page === 1) {
                setSessions(Array.isArray(data.sessions) ? data.sessions : []);
            } else {
                setSessions((prev) => [...prev, ...(Array.isArray(data.sessions) ? data.sessions : [])]);
            }

            setHasMore(data.pagination?.page < data.pagination?.pages);
        } catch (error) {
            toast.error(t('history.loadError'));
            setSessions([]);
        } finally {
            setLoading(false);
        }
    };

    const filteredSessions = (Array.isArray(sessions) ? sessions : []).filter(
        (session) => session.title?.toLowerCase().includes(search.toLowerCase())
    );

    const openDeleteDialog = (sessionId: string) => {
        setSessionToDelete(sessionId);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!sessionToDelete) return;

        try {
            await aiService.deleteSession(sessionToDelete);
            setSessions((prev) => prev.filter((s) => s._id !== sessionToDelete));
            toast.success(t('chat.conversationDeleted'));
        } catch (error) {
            toast.error(t('chat.cannotDeleteConversation'));
        } finally {
            setSessionToDelete(null);
        }
    };

    return (
        <div className="p-4 md:p-6 lg:p-8 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-dark-900">{t('history.chat')}</h1>
                    <p className="mt-1 text-dark-600">
                        {t('history.chatDescription')}
                    </p>
                </div>
            </div>

            {/* Search */}
            <div className="flex items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-dark-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('history.searchChat')}
                        className="w-full rounded-lg border border-dark-200 py-2.5 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                </div>
            </div>

            {/* Sessions List */}
            <div className="rounded-xl border border-dark-200 bg-white">
                {loading && page === 1 ? (
                    <div className="flex h-64 items-center justify-center">
                        <Loading size="lg" />
                    </div>
                ) : filteredSessions.length > 0 ? (
                    <div className="divide-y divide-dark-100">
                        {filteredSessions.map((session) => (
                            <div
                                key={session._id}
                                className="flex items-center justify-between p-4 hover:bg-dark-50"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100">
                                        <MessageSquare className="h-6 w-6 text-brand-500" />
                                    </div>
                                    <div>
                                        <h3 className="font-medium text-dark-900">
                                            {session.title || t('chat.newChat')}
                                        </h3>
                                        <div className="mt-1 flex items-center gap-3 text-sm text-dark-500">
                                            <span className="flex items-center gap-1">
                                                <Calendar className="h-4 w-4" />
                                                {formatDate(session.createdAt)}
                                            </span>
                                            <span>•</span>
                                            <span>{session.messageCount || 0} {t('chat.messages')}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Link href={`/dashboard/ai/chat?session=${session._id}`}>
                                        <Button size="sm" variant="outline">
                                            <ExternalLink className="mr-1 h-4 w-4" />
                                            {t('common.open')}
                                        </Button>
                                    </Link>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => openDeleteDialog(session._id)}
                                        className="text-red-500 hover:bg-red-50 hover:text-red-600"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex h-64 flex-col items-center justify-center text-center">
                        <MessageSquare className="h-12 w-12 text-dark-300" />
                        <p className="mt-4 font-medium text-dark-900">
                            {t('history.noChatHistory')}
                        </p>
                        <p className="mt-1 text-sm text-dark-500">
                            {t('history.startNewChat')}
                        </p>
                        <Link href="/dashboard/ai/chat">
                            <Button className="mt-4">{t('chat.startChat')}</Button>
                        </Link>
                    </div>
                )}

                {/* Load More */}
                {hasMore && filteredSessions.length > 0 && (
                    <div className="border-t border-dark-100 p-4 text-center">
                        <Button
                            variant="ghost"
                            onClick={() => setPage((p) => p + 1)}
                            isLoading={loading}
                        >
                            {t('common.loadMore')}
                        </Button>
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
        </div>
    );
}
