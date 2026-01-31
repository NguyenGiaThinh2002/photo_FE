/**
 * Language Switcher Component - Đơn giản nhất
 */

'use client';

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';
import { Globe, Check } from 'lucide-react';
import { cn } from '@/utils/helpers';
import { useState, useRef, useEffect } from 'react';

const locales = [
    { code: 'vi', name: 'Tiếng Việt', flagCode: 'vn' },
    { code: 'en', name: 'English', flagCode: 'us' },
];

export default function LanguageSwitcher() {
    const currentLocale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const changeLanguage = (newLocale: string) => {
        if (newLocale === currentLocale) {
            setIsOpen(false);
            return;
        }

        // Lấy pathname hiện tại và tách các segment
        const segments = pathname.split('/').filter(Boolean);
        
        // Xóa locale cũ nếu có
        if (segments.length > 0 && ['vi', 'en'].includes(segments[0])) {
            segments.shift();
        }
        
        // Tạo path mới với locale mới
        const newPath = segments.length > 0 ? `/${newLocale}/${segments.join('/')}` : `/${newLocale}`;
        
        // Lấy query string nếu có
        const searchParams = window.location.search;
        const newUrl = newPath + searchParams;
        
        // Set cookie trước khi navigate
        document.cookie = `locale=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
        
        // Sử dụng hard navigation để đảm bảo server re-render với locale mới
        // router.replace không reload trang nên next-intl không load messages mới
        window.location.href = newUrl;
        setIsOpen(false);
    };

    const currentLocaleData = locales.find(l => l.code === currentLocale) || locales[0];

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg',
                    'text-sm font-medium text-dark-600 dark:text-dark-300',
                    'hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors',
                    'border border-dark-200 dark:border-dark-600'
                )}
            >
                <Globe className="h-4 w-4" />
                <span className="hidden sm:inline">
                    <span className={`fi fi-${currentLocaleData.flagCode} mr-2`}></span>
                    {currentLocaleData.name}
                </span>
                <span className="sm:hidden">
                    <span className={`fi fi-${currentLocaleData.flagCode}`}></span>
                </span>
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-800 rounded-xl shadow-lg border border-dark-200 dark:border-dark-600 py-1 z-50">
                    {locales.map((localeItem) => {
                        const isActive = currentLocale === localeItem.code;
                        return (
                            <button
                                key={localeItem.code}
                                onClick={() => changeLanguage(localeItem.code)}
                                className={cn(
                                    'w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left',
                                    'hover:bg-dark-50 dark:hover:bg-dark-700 transition-colors',
                                    isActive && 'bg-brand-50 dark:bg-brand-900/20 text-brand-500'
                                )}
                            >
                                <span className={`fi fi-${localeItem.flagCode} text-lg`}></span>
                                <span className="flex-1">{localeItem.name}</span>
                                {isActive && <Check className="h-4 w-4 text-brand-500" />}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
