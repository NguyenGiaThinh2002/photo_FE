/**
 * Loading Component
 * Hiển thị loading spinner
 */

'use client';

import { cn } from '@/utils/helpers';

interface LoadingProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
    text?: string;
    fullScreen?: boolean;
}

export function Loading({
    size = 'md',
    className,
    text,
    fullScreen = false,
}: LoadingProps) {
    const sizeClasses = {
        sm: 'w-4 h-4 border-2',
        md: 'w-8 h-8 border-3',
        lg: 'w-12 h-12 border-4',
    };

    const spinner = (
        <div className={cn('flex flex-col items-center justify-center gap-3', className)}>
            <div
                className={cn(
                    'animate-spin rounded-full border-brand-500 border-t-transparent',
                    sizeClasses[size]
                )}
            />
            {text && <p className="text-sm text-dark-500">{text}</p>}
        </div>
    );

    if (fullScreen) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
                {spinner}
            </div>
        );
    }

    return spinner;
}

/**
 * Skeleton Loading
 */
interface SkeletonProps {
    className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
    return (
        <div
            className={cn(
                'animate-pulse rounded-md bg-dark-200',
                className
            )}
        />
    );
}

/**
 * Page Loading
 */
export function PageLoading() {
    return (
        <div className="flex h-[50vh] items-center justify-center">
            <Loading size="lg" text="Đang tải..." />
        </div>
    );
}

export default Loading;
