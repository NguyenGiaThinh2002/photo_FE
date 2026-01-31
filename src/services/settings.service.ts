/**
 * Settings Service
 * API calls cho user settings
 */

import apiClient from './apiClient';

// Types
export interface PersonalKeyInfo {
    hasKey: boolean;
    maskedKey: string | null;
    status: {
        isValid: boolean;
        lastChecked?: string;
        error?: string;
    };
}

export interface PersonalKeysInfo {
    gemini: PersonalKeyInfo;
    openai: PersonalKeyInfo;
    anthropic: PersonalKeyInfo;
}

export interface ApiKeySettings {
    source: 'system' | 'personal';
    hasPersonalKey: boolean;
    maskedApiKey: string | null;
    personalProvider: 'gemini' | 'openai' | 'anthropic' | 'other';
    personalKeyStatus: {
        isValid: boolean;
        lastChecked: string | null;
        error: string | null;
    };
    // New: info for all personal keys
    personalKeysInfo?: PersonalKeysInfo;
}

export interface UiSettings {
    theme: 'light' | 'dark' | 'system';
    language: 'vi' | 'en';
    sidebarCollapsed: boolean;
}

export interface NotificationSettings {
    email: boolean;
    browser: boolean;
    usageAlerts: boolean;
}

export interface UserSettings {
    _id: string;
    userId: string;
    apiKeySettings: ApiKeySettings;
    uiSettings: UiSettings;
    notificationSettings: NotificationSettings;
    createdAt: string;
    updatedAt: string;
}

export interface ValidateKeyResult {
    isValid: boolean;
    error?: string;
    responseTime?: number;
    model?: string;
}

// API calls
export const settingsService = {
    /**
     * Lấy tất cả settings
     */
    getSettings: async (): Promise<UserSettings> => {
        const response = await apiClient.get('/user/settings');
        return response.data.data;
    },

    /**
     * Cập nhật API key settings
     */
    updateApiKeySettings: async (data: {
        source?: 'system' | 'personal';
        personalApiKey?: string | null;
        personalProvider?: 'gemini' | 'openai' | 'anthropic' | 'other';
        provider?: 'gemini' | 'openai' | 'anthropic'; // New: specify provider for key
    }): Promise<ApiKeySettings> => {
        const response = await apiClient.put('/user/settings/api-key', data);
        return response.data.data;
    },

    /**
     * Validate personal API key
     */
    validatePersonalApiKey: async (apiKey: string, provider: string = 'gemini'): Promise<ValidateKeyResult> => {
        const response = await apiClient.post('/user/settings/api-key/validate', { apiKey, provider });
        return response.data.data;
    },

    /**
     * Xóa personal API key cho một provider cụ thể
     */
    deletePersonalApiKey: async (provider?: string): Promise<ApiKeySettings> => {
        const response = await apiClient.delete('/user/settings/api-key', {
            data: provider ? { provider } : undefined
        });
        return response.data.data;
    },

    /**
     * Cập nhật UI settings
     */
    updateUiSettings: async (data: Partial<UiSettings>): Promise<UiSettings> => {
        const response = await apiClient.put('/user/settings/ui', data);
        return response.data.data;
    },

    /**
     * Cập nhật notification settings
     */
    updateNotificationSettings: async (data: Partial<NotificationSettings>): Promise<NotificationSettings> => {
        const response = await apiClient.put('/user/settings/notifications', data);
        return response.data.data;
    }
};

export default settingsService;
