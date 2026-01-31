/**
 * Dashboard Layout
 * Layout cho các trang trong dashboard với Sidebar và Navbar
 */

'use client';

import { useState } from 'react';
import { ProtectedRoute, Navbar, Sidebar } from '@/components';
import { UsageProvider } from '@/contexts';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    return (
        <ProtectedRoute>
            <UsageProvider>
                <div className="flex h-screen overflow-hidden bg-dark-50">

                    <Sidebar
                        isOpen={sidebarOpen}
                        onClose={() => setSidebarOpen(false)}
                        collapsed={sidebarCollapsed}
                        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
                    />

                    {/* Main content */}
                    <div className="flex flex-1 flex-col overflow-hidden">
                        {/* Navbar */}
                        <Navbar onMenuClick={() => setSidebarOpen(true)} />

                        {/* Page content */}
                        <main className="flex-1 overflow-y-auto">
                            <div className="max-w-[1600px] mx-auto">
                                {children}
                            </div>
                        </main>
                    </div>
                </div>
            </UsageProvider>
        </ProtectedRoute>
    );
}
