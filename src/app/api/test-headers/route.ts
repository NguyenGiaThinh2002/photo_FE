/**
 * Test Headers API
 * Returns all request headers for debugging
 */

import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const headers = new Headers(request.headers);

    // Convert headers to object
    const headersObj: Record<string, string> = {};
    headers.forEach((value, key) => {
        headersObj[key] = value;
    });

    return NextResponse.json({
        success: true,
        headers: headersObj,
        geoHeaders: {
            'cf-ipcountry': headers.get('cf-ipcountry'),
            'x-vercel-ip-country': headers.get('x-vercel-ip-country'),
            'x-geoip-country-code': headers.get('x-geoip-country-code'),
            'cloudfront-viewer-country': headers.get('cloudfront-viewer-country'),
        },
        ip: headers.get('x-forwarded-for')?.split(',')[0] || headers.get('x-real-ip') || 'unknown',
    });
}
