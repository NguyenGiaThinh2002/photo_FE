'use client';

import Image from 'next/image';
import { useTheme } from '@/contexts';

interface LogoProps {
    height?: number;
    className?: string;
}

// Logo aspect ratio: 5409x2048 ≈ 2.64:1
const LOGO_ASPECT_RATIO = 5409 / 2048;

export function Logo({ height = 32, className = '' }: LogoProps) {
    const { resolvedTheme } = useTheme();

    // Calculate width based on aspect ratio
    const width = Math.round(height * LOGO_ASPECT_RATIO);

    // Use logo_dark.png for dark mode, logo_light.png for light mode
    const logoSrc = resolvedTheme === 'dark'
        ? '/Logo/logo_dark.png'
        : '/Logo/logo_light.png';

    return (
        <Image
            src={logoSrc}
            alt="Appvip Logo"
            width={width}
            height={height}
            className={className}
            priority
        />
    );
}

export default Logo;
