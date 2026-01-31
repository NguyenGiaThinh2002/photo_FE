/**
 * Locale Link Component
 * Link component tự động thêm locale prefix
 */

'use client';

import { useLocale } from 'next-intl';
import NextLink from 'next/link';
import { ComponentProps } from 'react';

type LinkProps = ComponentProps<typeof NextLink>;

export function Link({ href, ...props }: LinkProps) {
    const locale = useLocale();

    // Convert href to string for manipulation
    const hrefString = typeof href === 'string' ? href : href.pathname || '';

    // Check if href already has locale prefix
    const hasLocalePrefix = /^\/(vi|en)(\/|$)/.test(hrefString);

    // Add locale prefix if not present and not external link
    let finalHref = href;
    if (!hasLocalePrefix && hrefString.startsWith('/') && !hrefString.startsWith('/api')) {
        if (typeof href === 'string') {
            finalHref = `/${locale}${href}`;
        } else {
            finalHref = {
                ...href,
                pathname: `/${locale}${href.pathname || ''}`,
            };
        }
    }

    return <NextLink href={finalHref} {...props} />;
}

export default Link;
