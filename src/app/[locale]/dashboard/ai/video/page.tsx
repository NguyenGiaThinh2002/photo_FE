/**
 * AI Video Generation Page
 * Trang tạo video bằng AI
 */

'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Video, Download, Loader2, Sparkles, Wand2, Play, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

import { aiService } from '@/services';
import { GeneratedVideo } from '@/types';
import { Button, Textarea } from '@/components';

const RESOLUTIONS = [
    { value: '480p', label: '480p' },
    { value: '720p', label: '720p (HD)' },
    { value: '1080p', label: '1080p (Full HD)' },
];

export default function VideoGenerationPage() {
    const t = useTranslations();
    const [prompt, setPrompt] = useState('');
    const [resolution, setResolution] = useState('720p');
    const [duration, setDuration] = useState(10);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedVideos, setGeneratedVideos] = useState<GeneratedVideo[]>([]);

    const DURATIONS = [
        { value: 5, label: `5 ${t('video.seconds')}` },
        { value: 10, label: `10 ${t('video.seconds')}` },
        { value: 15, label: `15 ${t('video.seconds')}` },
        { value: 30, label: `30 ${t('video.seconds')}` },
    ];

    const generateVideo = async () => {
        if (!prompt.trim()) {
            toast.error(t('video.emptyPrompt'));
            return;
        }

        setIsGenerating(true);

        try {
            const video = await aiService.generateVideo({
                prompt,
                resolution,
                duration,
            });

            setGeneratedVideos((prev) => [video, ...prev]);
            toast.success(t('video.generateSuccess'));
        } catch (error: any) {
            toast.error(error.message || t('video.generateError'));
        } finally {
            setIsGenerating(false);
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
            a.download = `ai-video-${Date.now()}.mp4`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success(t('video.downloadSuccess'));
        } catch (error) {
            toast.error(t('video.downloadError'));
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-dark-900">{t('video.title')}</h1>
                <p className="mt-1 text-dark-600">
                    {t('video.description')}
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Form */}
                <div className="lg:col-span-1">
                    <div className="rounded-xl border border-dark-200 bg-white p-6">
                        <div className="space-y-5">
                            {/* Prompt */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-dark-700">
                                    {t('video.prompt')}
                                </label>
                                <Textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder={t('video.promptPlaceholder')}
                                    rows={4}
                                />
                            </div>

                            {/* Resolution */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-dark-700">
                                    {t('video.resolution')}
                                </label>
                                <div className="flex gap-2">
                                    {RESOLUTIONS.map((r) => (
                                        <button
                                            key={r.value}
                                            onClick={() => setResolution(r.value)}
                                            className={`flex-1 rounded-lg border px-3 py-2 text-sm transition-colors ${resolution === r.value
                                                ? 'border-brand-500 bg-brand-50 text-brand-600'
                                                : 'border-dark-200 text-dark-600 hover:border-dark-300'
                                                }`}
                                        >
                                            {r.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Duration */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-dark-700">
                                    {t('video.duration')}
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {DURATIONS.map((d) => (
                                        <button
                                            key={d.value}
                                            onClick={() => setDuration(d.value)}
                                            className={`rounded-lg border px-3 py-2 text-sm transition-colors ${duration === d.value
                                                ? 'border-brand-500 bg-brand-50 text-brand-600'
                                                : 'border-dark-200 text-dark-600 hover:border-dark-300'
                                                }`}
                                        >
                                            {d.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Generate Button */}
                            <Button
                                className="w-full"
                                size="lg"
                                onClick={generateVideo}
                                disabled={!prompt.trim() || isGenerating}
                                isLoading={isGenerating}
                            >
                                <Wand2 className="mr-2 h-5 w-5" />
                                {t('video.generate')}
                            </Button>
                        </div>
                    </div>

                    {/* Info */}
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <div className="flex gap-3">
                            <Clock className="h-5 w-5 flex-shrink-0 text-amber-600" />
                            <div>
                                <h4 className="font-medium text-amber-900">{t('video.notice')}</h4>
                                <p className="mt-1 text-sm text-amber-700">
                                    {t('video.noticeText')}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Tips */}
                    <div className="mt-4 rounded-xl border border-primary-200 bg-brand-50 p-4">
                        <div className="flex gap-3">
                            <Sparkles className="h-5 w-5 flex-shrink-0 text-brand-500" />
                            <div>
                                <h4 className="font-medium text-primary-900">{t('video.tips')}</h4>
                                <ul className="mt-2 space-y-1 text-sm text-brand-600">
                                    <li>• {t('video.tip1')}</li>
                                    <li>• {t('video.tip2')}</li>
                                    <li>• {t('video.tip3')}</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Generated Videos */}
                <div className="lg:col-span-2">
                    <div className="rounded-xl border border-dark-200 bg-white p-6">
                        <h3 className="mb-4 font-semibold text-dark-900">{t('video.generated')}</h3>

                        {isGenerating && (
                            <div className="mb-4 flex items-center gap-3 rounded-lg bg-brand-50 p-4">
                                <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                                <span className="text-sm text-brand-600">
                                    {t('video.generating')}
                                </span>
                            </div>
                        )}

                        {generatedVideos.length > 0 ? (
                            <div className="grid gap-4 sm:grid-cols-2">
                                {generatedVideos.map((video) => (
                                    <div
                                        key={video._id}
                                        className="overflow-hidden rounded-xl border border-dark-200"
                                    >
                                        <div className="relative aspect-video bg-dark-900">
                                            {video.status === 'completed' && (video.url || video.resultUrl) ? (
                                                <video
                                                    src={video.url || video.resultUrl}
                                                    controls
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center">
                                                    {video.status === 'processing' ? (
                                                        <div className="text-center">
                                                            <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-500" />
                                                            <p className="mt-2 text-sm text-white">{t('video.processing')}...</p>
                                                        </div>
                                                    ) : (
                                                        <Play className="h-12 w-12 text-white" />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className="p-4">
                                            <p className="line-clamp-2 text-sm text-dark-600">
                                                {video.prompt}
                                            </p>
                                            <div className="mt-3 flex items-center justify-between">
                                                <div className="flex items-center gap-2 text-xs text-dark-500">
                                                    <span>{video.resolution || video.config?.resolution || 'N/A'}</span>
                                                    <span>•</span>
                                                    <span>{video.duration || video.config?.duration || 0}s</span>
                                                </div>
                                                {video.status === 'completed' && (video.url || video.resultUrl) && (
                                                    <Button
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
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex h-64 flex-col items-center justify-center rounded-lg border-2 border-dashed border-dark-200 text-center">
                                <Video className="h-12 w-12 text-dark-300" />
                                <p className="mt-4 font-medium text-dark-900">
                                    {t('video.noVideos')}
                                </p>
                                <p className="mt-1 text-sm text-dark-500">
                                    {t('video.noVideosHint')}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
