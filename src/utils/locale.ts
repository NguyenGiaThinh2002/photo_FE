/**
 * Locale Utility Functions
 * Các hàm tiện ích để xử lý locale và routing
 */

/**
 * Get path without locale prefix
 */
export function getPathWithoutLocale(pathname: string): string {
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length > 0 && ['vi', 'en'].includes(segments[0])) {
        segments.shift();
    }
    return segments.length > 0 ? '/' + segments.join('/') : '/';
}

/**
 * Build URL with new locale while preserving path and query params
 */
export function getLocaleUrl(newLocale: string, currentPathname: string, currentSearch?: string): string {
    // Get path without locale
    const pathWithoutLocale = getPathWithoutLocale(currentPathname);
    
    // Build new path with new locale
    const newPath = `/${newLocale}${pathWithoutLocale === '/' ? '' : pathWithoutLocale}`;
    
    // Preserve query parameters
    const search = currentSearch || (typeof window !== 'undefined' ? window.location.search : '');
    
    return newPath + search;
}

/**
 * Update locale cookie
 */
export function setLocaleCookie(locale: string): void {
    if (typeof document !== 'undefined') {
        document.cookie = `locale=${locale}; path=/; max-age=31536000; SameSite=Lax`;
    }
}


