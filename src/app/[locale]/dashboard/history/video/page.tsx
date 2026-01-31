/**
 * Video History Page
 * Trang lịch sử video đã tạo
 */

'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Video, Search, Download, Play, Clock, Star } from 'lucide-react';
import toast from 'react-hot-toast';

import { historyService } from '@/services';
import { GeneratedVideo } from '@/types';
import { Loading, Button } from '@/components';
import { formatRelativeTime } from '@/utils/helpers';
import { cn } from '@/utils/helpers';

export default function VideoHistoryPage() {
    const t = useTranslations();
    const [videos, setVideos] = useState<GeneratedVideo[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [selectedVideo, setSelectedVideo] = useState<GeneratedVideo | null>(null);

    useEffect(() => {
        loadHistory();
    }, [page]);

    const loadHistory = async () => {
        try {
            setLoading(true);
            const data = await historyService.getVideoHistory({ page, limit: 12 });

            if (page === 1) {
                setVideos(data.videos);
            } else {
                setVideos((prev) => [...prev, ...data.videos]);
            }

            setHasMore(data.pagination.page < data.pagination.pages);
        } catch (error) {
            toast.error(t('video.loadError'));
        } finally {
            setLoading(false);
        }
    };

    const downloadVideo = async (video: GeneratedVideo) => {
        const videoUrl = video.url || video.resultUrl || '';
        if (!videoUrl) {
            toast.error(t('video.notReady'));
            return;
        }

        try {
            const response = await fetch(videoUrl);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ai-video-${video._id}.mp4`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success(t('video.downloadSuccess'));
        } catch (error) {
            toast.error(t('video.downloadError'));
        }
    };

    const rateVideo = async (video: GeneratedVideo, rating: number) => {
        try {
            await historyService.rate({
                type: 'video',
                id: video._id,
                rating,
            });

            setVideos((prev) =>
                prev.map((v) =>
                    v._id === video._id ? { ...v, rating } : v
                )
            );

            toast.success(t('video.rateSuccess'));
        } catch (error) {
            toast.error(t('video.rateError'));
        }
    };

    const filteredVideos = videos.filter((video) =>
        video.prompt.toLowerCase().includes(search.toLowerCase())
    );

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'completed':
                return (
                    <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700">
                        {t('video.statusCompleted')}
                    </span>
                );
            case 'processing':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700">
                        <Clock className="h-3 w-3" />
                        {t('video.statusProcessing')}
                    </span>
                );
            case 'failed':
                return (
                    <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700">
                        {t('video.statusFailed')}
                    </span>
                );
            default:
                return null;
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-dark-900">{t('history.video')}</h1>
                <p className="mt-1 text-dark-600">
                    {t('history.videoDescription')}
                </p>
            </div>

            {/* Search */}
            <div className="flex items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-dark-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('history.searchVideo')}
                        className="w-full rounded-lg border border-dark-200 py-2.5 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                </div>
            </div>

            {/* Videos Grid */}
            {loading && page === 1 ? (
                <div className="flex h-64 items-center justify-center">
                    <Loading size="lg" />
                </div>
            ) : filteredVideos.length > 0 ? (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredVideos.map((video) => (
                            <div
                                key={video._id}
                                className="overflow-hidden rounded-xl border border-dark-200 bg-white"
                            >
                                <div
                                    className="relative aspect-video cursor-pointer bg-dark-900"
                                    onClick={() => video.status === 'completed' && setSelectedVideo(video)}
                                >
                                    {video.thumbnailUrl ? (
                                        <img
                                            src={video.thumbnailUrl}
                                            alt={video.prompt}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center">
                                            <Video className="h-12 w-12 text-dark-600" />
                                        </div>
                                    )}
                                    {video.status === 'completed' && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity hover:opacity-100">
                                            <div className="rounded-full bg-white/90 p-3">
                                                <Play className="h-6 w-6 text-dark-900" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="p-4">
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="line-clamp-2 flex-1 text-sm text-dark-600">
                                            {video.prompt}
                                        </p>
                                        {getStatusBadge(video.status)}
                                    </div>
                                    <div className="mt-3 flex items-center justify-between text-xs text-dark-500">
                                        <div className="flex items-center gap-2">
                                            <span>{video.resolution || video.config?.resolution || 'N/A'}</span>
                                            <span>•</span>
                                            <span>{video.duration || video.config?.duration || 0}s</span>
                                        </div>
                                        <span>{formatRelativeTime(video.createdAt)}</span>
                                    </div>
                                    {video.status === 'completed' && (video.url || video.resultUrl) && (
                                        <Button
                                            className="mt-3 w-full"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => downloadVideo(video)}
                                        >
                                            <Download className="mr-1 h-4 w-4" />
                                            {t('common.download')}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Load More */}
                    {hasMore && (
                        <div className="text-center">
                            <Button
                                variant="outline"
                                onClick={() => setPage((p) => p + 1)}
                                isLoading={loading}
                            >
                                {t('common.loadMore')}
                            </Button>
                        </div>
                    )}
                </>
            ) : (
                <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dark-200 bg-white text-center">
                    <Video className="h-12 w-12 text-dark-300" />
                    <p className="mt-4 font-medium text-dark-900">
                        {t('history.noVideoHistory')}
                    </p>
                    <p className="mt-1 text-sm text-dark-500">
                        {t('history.startNewVideo')}
                    </p>
                </div>
            )}

            {/* Video Modal */}
            {selectedVideo && (selectedVideo.url || selectedVideo.resultUrl) && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                    onClick={() => setSelectedVideo(null)}
                >
                    <div
                        className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative aspect-video bg-dark-900">
                            <video
                                src={selectedVideo.url || selectedVideo.resultUrl}
                                controls
                                autoPlay
                                className="h-full w-full"
                            />
                        </div>
                        <div className="p-6">
                            <p className="text-dark-600">{selectedVideo.prompt}</p>
                            <div className="mt-4 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-dark-500">{t('history.rate')}:</span>
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            onClick={() => rateVideo(selectedVideo, star)}
                                            className="focus:outline-none"
                                        >
                                            <Star
                                                className={cn(
                                                    'h-5 w-5',
                                                    star <= (selectedVideo.rating || 0)
                                                        ? 'fill-yellow-400 text-yellow-400'
                                                        : 'text-dark-300'
                                                )}
                                            />
                                        </button>
                                    ))}
                                </div>
                                <Button onClick={() => downloadVideo(selectedVideo)}>
                                    <Download className="mr-2 h-4 w-4" />
                                    {t('common.download')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
