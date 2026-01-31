/**
 * Root Page - Redirect to locale
 * Trang này sẽ redirect đến /{locale}/
 */

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export default function RootPage() {
    // Get locale from cookie or default to 'vi'
    const cookieStore = cookies();
    const locale = cookieStore.get('locale')?.value || 'vi';

    // Redirect to locale-prefixed route
    redirect(`/${locale}`);
}
