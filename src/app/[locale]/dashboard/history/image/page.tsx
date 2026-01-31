/**
 * Image History Page
 * Trang lịch sử hình ảnh đã tạo
 */

'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Image as ImageIcon, Search, Download, Calendar, Star, Trash2, Heart, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    Button as MuiButton,
} from '@mui/material';

import { historyService, aiService } from '@/services';
import { GeneratedImage } from '@/types';
import { Loading, Button } from '@/components';
import { formatDate, formatRelativeTime } from '@/utils/helpers';
import { cn } from '@/utils/helpers';

// API base URL để xử lý relative URLs
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

/**
 * Chuyển đổi URL ảnh để đảm bảo có thể truy cập
 * - URL absolute (https://api.domain.com/...): giữ nguyên
 * - URL relative (/api/cloud/image/...): đi qua Next.js proxy
 * - URL localhost: chuyển thành relative để đi qua proxy
 * - base64 data URL: giữ nguyên
 */
const getImageUrl = (url: string | undefined): string => {
    if (!url) return '';

    // base64 data URL - giữ nguyên
    if (url.startsWith('data:')) {
        return url;
    }

    // Nếu URL đã là absolute với domain thực (không phải localhost), giữ nguyên
    if (url.startsWith('http') && !url.includes('localhost')) {
        return url;
    }

    // Nếu URL có localhost, chuyển thành relative
    if (url.includes('localhost:5000') || url.includes('localhost:3000')) {
        const match = url.match(/\/api\/cloud\/image\/.+/);
        if (match) return match[0];
    }

    // Nếu URL chứa /api/cloud/image/, lấy phần relative
    if (url.includes('/api/cloud/image/')) {
        const match = url.match(/\/api\/cloud\/image\/.+/);
        if (match) return match[0];
    }

    // Nếu là relative URL bắt đầu bằng /api, giữ nguyên
    if (url.startsWith('/api')) {
        return url;
    }

    return url;
};

export default function ImageHistoryPage() {
    const t = useTranslations();
    const [images, setImages] = useState<GeneratedImage[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [deleteDialog, setDeleteDialog] = useState<GeneratedImage | null>(null);
    const [failedImages, setFailedImages] = useState<Set<string>>(new Set()); // Track failed images

    useEffect(() => {
        loadHistory();
    }, [page]);

    const loadHistory = async () => {
        try {
            setLoading(true);
            const data = await historyService.getImageHistory({ page, limit: 20 });

            if (page === 1) {
                setImages(data.images);
            } else {
                setImages((prev) => [...prev, ...data.images]);
            }

            setHasMore(data.pagination.page < data.pagination.pages);
        } catch (error) {
            toast.error(t('errors.general'));
        } finally {
            setLoading(false);
        }
    };

    const downloadImage = async (image: GeneratedImage) => {
        const imageUrl = getImageUrl(image.url || image.resultUrl);
        if (!imageUrl) {
            toast.error(t('image.downloadError'));
            return;
        }
        try {
            // Use proxy download to avoid CORS issues in production
            const blob = await aiService.proxyDownloadImage(imageUrl);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ai-image-${image._id}.png`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success(t('image.downloadSuccess'));
        } catch (error) {
            // Fallback to direct download if proxy fails
            try {
                const response = await fetch(imageUrl);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `ai-image-${image._id}.png`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast.success(t('image.downloadSuccess'));
            } catch {
                toast.error(t('image.downloadError'));
            }
        }
    };

    const deleteImage = async (image: GeneratedImage, e?: React.MouseEvent) => {
        if (e) {
            e.stopPropagation();
        }

        // Mở dialog xác nhận
        setDeleteDialog(image);
    };

    const confirmDelete = async () => {
        if (!deleteDialog) return;

        try {
            setDeleting(deleteDialog._id);
            await historyService.deleteImage(deleteDialog._id);

            // Xóa ảnh khỏi danh sách local
            setImages((prev) => prev.filter((img) => img._id !== deleteDialog._id));

            // Đóng modal nếu đang xem ảnh này
            if (selectedImage?._id === deleteDialog._id) {
                setSelectedImage(null);
            }

            toast.success(t('image.deleteSuccess') || 'Xóa ảnh thành công');
        } catch (error) {
            toast.error(t('image.deleteError') || 'Không thể xóa ảnh');
        } finally {
            setDeleting(null);
            setDeleteDialog(null);
        }
    };

    const rateImage = async (image: GeneratedImage, rating: number) => {
        try {
            await historyService.rate({
                type: 'image',
                id: image._id,
                rating,
            });

            setImages((prev) =>
                prev.map((img) =>
                    img._id === image._id ? { ...img, rating } : img
                )
            );

            toast.success(t('history.rated'));
        } catch (error) {
            toast.error(t('errors.general'));
        }
    };

    const filteredImages = images.filter((image) =>
        image.prompt.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="p-4 md:p-6 lg:p-8 space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-dark-900">{t('history.image')}</h1>
                <p className="mt-1 text-dark-600">
                    {t('image.description')}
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
                        placeholder={t('common.search') + '...'}
                        className="w-full rounded-lg border border-dark-200 py-2.5 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                </div>
            </div>

            {/* Images Grid */}
            {loading && page === 1 ? (
                <div className="flex h-64 items-center justify-center">
                    <Loading size="lg" />
                </div>
            ) : filteredImages.length > 0 ? (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                        {filteredImages.map((image) => (
                            <div
                                key={image._id}
                                className="group relative overflow-hidden rounded-xl border border-dark-200 bg-white"
                            >
                                <div
                                    className="aspect-square cursor-pointer"
                                    onClick={() => setSelectedImage(image)}
                                >
                                    {failedImages.has(image._id) ? (
                                        // Show placeholder div when image fails
                                        <div className="h-full w-full flex items-center justify-center bg-dark-100">
                                            <ImageIcon className="h-12 w-12 text-dark-300" />
                                        </div>
                                    ) : (
                                        <img
                                            src={getImageUrl(image.url || image.resultUrl)}
                                            alt={image.prompt}
                                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                            crossOrigin="anonymous"
                                            onError={(e) => {
                                                // Mark image as failed to prevent infinite loop
                                                setFailedImages(prev => new Set(prev).add(image._id));
                                            }}
                                        />
                                    )}
                                </div>
                                <div className="p-3">
                                    <p className="line-clamp-2 text-sm text-dark-600">
                                        {image.prompt}
                                    </p>
                                    <div className="mt-2 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-dark-400">
                                                {formatRelativeTime(image.createdAt)}
                                            </span>
                                            {image.expiresAt && (
                                                <span className="flex items-center gap-1 text-xs text-orange-500" title={t('image.expiresIn')}>
                                                    <Clock className="h-3 w-3" />
                                                    {Math.ceil((new Date(image.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))}{t('image.days')}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={() => downloadImage(image)}
                                                className="rounded-lg p-1.5 text-dark-400 hover:bg-dark-100 hover:text-dark-600"
                                                title={t('common.download')}
                                            >
                                                <Download className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={(e) => deleteImage(image, e)}
                                                disabled={deleting === image._id}
                                                className="rounded-lg p-1.5 text-dark-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                                                title={t('common.delete')}
                                            >
                                                {deleting === image._id ? (
                                                    <Loading size="sm" />
                                                ) : (
                                                    <Trash2 className="h-4 w-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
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
                    <ImageIcon className="h-12 w-12 text-dark-300" />
                    <p className="mt-4 font-medium text-dark-900">
                        {t('image.noImages')}
                    </p>
                    <p className="mt-1 text-sm text-dark-500">
                        {t('history.empty')}
                    </p>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={!!deleteDialog}
                onClose={() => !deleting && setDeleteDialog(null)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Xác nhận xóa ảnh</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Bạn có chắc chắn muốn xóa ảnh này khỏi lịch sử?
                        {deleteDialog && (
                            <span className="mt-2 block text-sm text-dark-600">
                                <strong>Nội dung:</strong> {deleteDialog.prompt}
                            </span>
                        )}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <MuiButton
                        onClick={() => setDeleteDialog(null)}
                        color="inherit"
                        disabled={!!deleting}
                    >
                        Hủy
                    </MuiButton>
                    <MuiButton
                        onClick={confirmDelete}
                        color="error"
                        variant="contained"
                        disabled={!!deleting}
                    >
                        {deleting ? 'Đang xóa...' : 'Xóa'}
                    </MuiButton>
                </DialogActions>
            </Dialog>

            {/* Image Modal */}
            {selectedImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                    onClick={() => setSelectedImage(null)}
                >
                    <div
                        className="max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-white"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative">
                            {failedImages.has(selectedImage._id) ? (
                                <div className="h-64 w-full flex items-center justify-center bg-dark-100">
                                    <ImageIcon className="h-16 w-16 text-dark-300" />
                                </div>
                            ) : (
                                <img
                                    src={getImageUrl(selectedImage.url || selectedImage.resultUrl)}
                                    alt={selectedImage.prompt}
                                    className="max-h-[70vh] w-full object-contain"
                                    crossOrigin="anonymous"
                                    onError={() => {
                                        setFailedImages(prev => new Set(prev).add(selectedImage._id));
                                    }}
                                />
                            )}
                        </div>
                        <div className="p-6">
                            <p className="text-dark-600">{selectedImage.prompt}</p>
                            <div className="mt-4 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-dark-500">{t('history.rate')}:</span>
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            onClick={() => rateImage(selectedImage, star)}
                                            className="focus:outline-none"
                                        >
                                            <Star
                                                className={cn(
                                                    'h-5 w-5',
                                                    star <= (selectedImage.rating || 0)
                                                        ? 'fill-yellow-400 text-yellow-400'
                                                        : 'text-dark-300'
                                                )}
                                            />
                                        </button>
                                    ))}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() => deleteImage(selectedImage)}
                                        disabled={deleting === selectedImage._id}
                                        className="text-red-500 hover:bg-red-50 hover:text-red-600"
                                    >
                                        {deleting === selectedImage._id ? (
                                            <Loading size="sm" className="mr-2" />
                                        ) : (
                                            <Trash2 className="mr-2 h-4 w-4" />
                                        )}
                                        {t('common.delete')}
                                    </Button>
                                    <Button onClick={() => downloadImage(selectedImage)}>
                                        <Download className="mr-2 h-4 w-4" />
                                        {t('common.download')}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
