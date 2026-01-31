/**
 * Dashboard Pricing Page
 * Trang hiển thị các gói dịch vụ cho user đã đăng nhập
 */

'use client';

import { PricingSection } from '@/components';

export default function PricingPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
            <PricingSection
                showTitle={true}
                variant="dashboard"
                className="py-12"
            />
        </div>
    );
}
