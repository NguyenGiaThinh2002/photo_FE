/**
 * Usage Context
 * Quản lý thông tin usage toàn cục (số lượt tạo ảnh và chat còn lại)
 */

'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { userService, settingsService } from '@/services';
import type { ApiKeySettings } from '@/services/settings.service';
import { useAuth } from '@/hooks/useAuth';

interface ImageUsage {
    used: number;
    limit: number;
    remaining: number;
    bonusImages: number;
}

interface ChatUsage {
    used: number;
    limit: number;
    remaining: number;
    isUnlimited: boolean;
}

interface UsageContextType {
    imageUsage: ImageUsage | null;
    chatUsage: ChatUsage | null;
    loading: boolean;
    usingPersonalKey: boolean;
    refreshUsage: () => Promise<void>;
    decrementImageUsage: (count?: number) => void;
    decrementChatUsage: (count?: number) => void;
}

const UsageContext = createContext<UsageContextType | undefined>(undefined);

export function UsageProvider({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useAuth();
    const [imageUsage, setImageUsage] = useState<ImageUsage | null>(null);
    const [chatUsage, setChatUsage] = useState<ChatUsage | null>(null);
    const [loading, setLoading] = useState(true);
    const [hasFetched, setHasFetched] = useState(false);
    const [usingPersonalKey, setUsingPersonalKey] = useState(false);

    const refreshUsage = useCallback(async () => {
        if (!isAuthenticated) {
            setImageUsage(null);
            setChatUsage(null);
            setUsingPersonalKey(false);
            setLoading(false);
            return;
        }

        try {
            // Fetch quota và API key settings song song
            const [quotaResponse, settingsData] = await Promise.all([
                userService.getQuota(),
                settingsService.getSettings().catch(() => null),
            ]);

            if (quotaResponse.data?.quota?.images) {
                const images = quotaResponse.data.quota.images;
                setImageUsage({
                    used: images.limit - images.remaining,
                    limit: images.limit,
                    remaining: images.remaining,
                    bonusImages: (quotaResponse.data.quota as any).bonusImages || 0,
                });
            }

            // Chat usage
            const quota = quotaResponse.data?.quota as any;
            if (quota?.chatRequests) {
                const chat = quota.chatRequests;
                setChatUsage({
                    used: chat.used || 0,
                    limit: chat.limit,
                    remaining: chat.isUnlimited ? Infinity : chat.remaining,
                    isUnlimited: chat.isUnlimited || false,
                });
            }

            // Kiểm tra xem có đang sử dụng personal key không
            // CHỈ khi source === 'personal' thì mới coi là đang dùng key cá nhân
            if (settingsData?.apiKeySettings) {
                const isPersonal = settingsData.apiKeySettings.source === 'personal';
                setUsingPersonalKey(isPersonal);
            } else {
                setUsingPersonalKey(false);
            }
        } catch (error: any) {
            // If 401, don't log as error - it's expected when not authenticated
            if (error?.response?.status !== 401) {
                console.error('Error fetching usage:', error);
            }
        } finally {
            setLoading(false);
        }
    }, [isAuthenticated]);

    // Giảm số lượt khi tạo ảnh thành công (cập nhật local state trước khi refresh)
    const decrementImageUsage = useCallback((count: number = 1) => {
        setImageUsage(prev => {
            if (!prev) return prev;
            const newRemaining = Math.max(0, prev.remaining - count);
            return {
                ...prev,
                used: prev.used + count,
                remaining: newRemaining,
            };
        });
    }, []);

    // Giảm số lượt chat khi gửi message thành công
    const decrementChatUsage = useCallback((count: number = 1) => {
        setChatUsage(prev => {
            if (!prev || prev.isUnlimited) return prev;
            const newRemaining = Math.max(0, prev.remaining - count);
            return {
                ...prev,
                used: prev.used + count,
                remaining: newRemaining,
            };
        });
    }, []);

    // Fetch usage only once when authenticated and not loading
    useEffect(() => {
        if (!isLoading && isAuthenticated && !hasFetched) {
            refreshUsage();
            setHasFetched(true);
        }

        // Reset when logging out
        if (!isLoading && !isAuthenticated && hasFetched) {
            setHasFetched(false);
            setImageUsage(null);
            setChatUsage(null);
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated, isLoading, hasFetched]);

    return (
        <UsageContext.Provider value={{ imageUsage, chatUsage, loading, usingPersonalKey, refreshUsage, decrementImageUsage, decrementChatUsage }}>
            {children}
        </UsageContext.Provider>
    );
}

export function useUsage() {
    const context = useContext(UsageContext);
    if (context === undefined) {
        throw new Error('useUsage must be used within a UsageProvider');
    }
    return context;
}

export default UsageContext;
