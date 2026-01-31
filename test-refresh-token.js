/**
 * Test Refresh Token Flow
 * Script để test refresh token functionality
 * 
 * Cách sử dụng:
 * 1. Copy accessToken từ browser DevTools (Application > Cookies hoặc Network tab)
 * 2. Chạy: node test-refresh-token.js <accessToken>
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

async function testRefreshToken() {
    console.log('='.repeat(60));
    console.log('Testing Refresh Token Flow');
    console.log('='.repeat(60));
    console.log(`API URL: ${API_URL}`);
    console.log('');

    // Test 1: Call refresh endpoint without token (should fail)
    console.log('Test 1: Refresh without token');
    console.log('-'.repeat(40));
    try {
        const res1 = await fetch(`${API_URL}/api/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
        });
        const data1 = await res1.json();
        console.log(`Status: ${res1.status}`);
        console.log(`Response:`, data1);
        console.log(res1.ok ? '✅ Unexpected success' : '✅ Expected failure');
    } catch (error) {
        console.log('❌ Network error:', error.message);
    }
    console.log('');

    // Test 2: Login and get tokens
    console.log('Test 2: Login to get tokens');
    console.log('-'.repeat(40));

    const testEmail = process.argv[2] || 'admin@example.com';
    const testPassword = process.argv[3] || 'Admin@123';

    let accessToken = null;
    let refreshToken = null;

    try {
        const loginRes = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: testEmail, password: testPassword }),
        });

        const loginData = await loginRes.json();
        console.log(`Login Status: ${loginRes.status}`);

        if (loginRes.ok && loginData.success) {
            accessToken = loginData.data.accessToken;
            // Get refreshToken from Set-Cookie header
            const setCookie = loginRes.headers.get('set-cookie');
            console.log('Set-Cookie header:', setCookie ? 'Present' : 'Not present');

            console.log('✅ Login successful');
            console.log(`Access Token: ${accessToken?.substring(0, 50)}...`);
            console.log(`User: ${loginData.data.user.email}`);
            console.log(`Plan: ${loginData.data.user.plan}`);
        } else {
            console.log('❌ Login failed:', loginData);
            return;
        }
    } catch (error) {
        console.log('❌ Login error:', error.message);
        return;
    }
    console.log('');

    // Test 3: Call API with access token
    console.log('Test 3: Call /api/user/me with access token');
    console.log('-'.repeat(40));
    try {
        const meRes = await fetch(`${API_URL}/api/user/me`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
        });
        const meData = await meRes.json();
        console.log(`Status: ${meRes.status}`);
        console.log(meRes.ok ? '✅ API call successful' : '❌ API call failed');
        if (meRes.ok) {
            console.log(`User email: ${meData.data?.user?.email}`);
            console.log(`User plan: ${meData.data?.user?.plan}`);
        }
    } catch (error) {
        console.log('❌ API error:', error.message);
    }
    console.log('');

    // Test 4: Call billing/usage with access token
    console.log('Test 4: Call /api/billing/usage with access token');
    console.log('-'.repeat(40));
    try {
        const usageRes = await fetch(`${API_URL}/api/billing/usage`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
        });
        const usageData = await usageRes.json();
        console.log(`Status: ${usageRes.status}`);
        console.log(usageRes.ok ? '✅ Usage API call successful' : '❌ Usage API call failed');
        if (usageRes.ok && usageData.data?.usage) {
            const { images, chatRequests } = usageData.data.usage;
            console.log(`Images: ${images.used}/${images.limit} (${images.percentage}%)`);
            console.log(`Chat: ${chatRequests.used}/${chatRequests.limit} (${chatRequests.isUnlimited ? 'Unlimited' : chatRequests.percentage + '%'})`);
        }
    } catch (error) {
        console.log('❌ Usage API error:', error.message);
    }
    console.log('');

    // Test 5: Call quota API with access token
    console.log('Test 5: Call /api/user/quota with access token');
    console.log('-'.repeat(40));
    try {
        const quotaRes = await fetch(`${API_URL}/api/user/quota`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
        });
        const quotaData = await quotaRes.json();
        console.log(`Status: ${quotaRes.status}`);
        console.log(quotaRes.ok ? '✅ Quota API call successful' : '❌ Quota API call failed');
        if (quotaRes.ok && quotaData.data?.quota) {
            const { images, chatRequests } = quotaData.data.quota;
            console.log(`Images: ${images.limit - images.remaining}/${images.limit} (remaining: ${images.remaining})`);
            console.log(`Chat: ${chatRequests.used}/${chatRequests.limit} (${chatRequests.isUnlimited ? 'Unlimited' : 'remaining: ' + chatRequests.remaining})`);
        }
    } catch (error) {
        console.log('❌ Quota API error:', error.message);
    }
    console.log('');

    console.log('='.repeat(60));
    console.log('Test Complete');
    console.log('='.repeat(60));
}

testRefreshToken().catch(console.error);
