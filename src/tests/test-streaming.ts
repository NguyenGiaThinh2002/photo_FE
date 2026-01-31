/**
 * Test file for Chat Streaming
 * Sử dụng trong browser console hoặc Node.js để test streaming
 */

// Test 1: Kiểm tra session và token
export async function testSession() {
    if (typeof window === 'undefined') {
        console.log('❌ Chỉ chạy được trên browser');
        return null;
    }

    const { getSession } = await import('next-auth/react');
    const session = await getSession();

    console.log('=== SESSION INFO ===');
    console.log('Session exists:', !!session);
    console.log('User:', session?.user?.email);
    console.log('AccessToken exists:', !!session?.accessToken);
    console.log('AccessToken (first 20 chars):', session?.accessToken?.substring(0, 20) + '...');

    return session;
}

// Test 2: Test streaming endpoint trực tiếp
export async function testStreamingEndpoint(message: string = 'Hello, test') {
    if (typeof window === 'undefined') {
        console.log('❌ Chỉ chạy được trên browser');
        return;
    }

    const { getSession } = await import('next-auth/react');
    const session = await getSession();
    const token = session?.accessToken;

    if (!token) {
        console.error('❌ Không có access token! Hãy đăng nhập trước.');
        return;
    }

    let baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    if (!baseURL.endsWith('/api')) {
        baseURL = baseURL.replace(/\/$/, '') + '/api';
    }

    console.log('=== STREAMING TEST ===');
    console.log('Base URL:', baseURL);
    console.log('Message:', message);
    console.log('Token exists:', !!token);

    try {
        const response = await fetch(`${baseURL}/ai/chat/stream`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            credentials: 'include',
            body: JSON.stringify({
                message,
                model: 'gemini-2.0-flash-exp',
                autoSave: true,
            }),
        });

        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);

        if (!response.ok) {
            const errorData = await response.json();
            console.error('❌ Error:', errorData);
            return;
        }

        console.log('✅ Connection established, reading stream...');

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) {
            console.error('❌ No response body');
            return;
        }

        let fullResponse = '';
        let chunkCount = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                console.log('✅ Stream finished');
                break;
            }

            const text = decoder.decode(value);
            const lines = text.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    try {
                        const jsonStr = line.slice(6);
                        if (!jsonStr.trim()) continue;

                        const parsed = JSON.parse(jsonStr);

                        if (parsed.type === 'chunk') {
                            chunkCount++;
                            fullResponse += parsed.content;
                            process.stdout?.write?.(parsed.content) || console.log(`Chunk ${chunkCount}:`, parsed.content);
                        } else if (parsed.type === 'done') {
                            console.log('\n=== FINAL RESULT ===');
                            console.log('Total chunks:', chunkCount);
                            console.log('Session ID:', parsed.sessionId);
                            console.log('Is new session:', parsed.isNewSession);
                            console.log('Tokens used:', parsed.tokensUsed);
                            console.log('Chat quota:', parsed.chatQuota);
                        } else if (parsed.type === 'error') {
                            console.error('❌ Stream error:', parsed.error);
                        }
                    } catch (e) {
                        // Skip invalid JSON
                    }
                }
            }
        }

        console.log('\n=== FULL RESPONSE ===');
        console.log(fullResponse);

    } catch (error) {
        console.error('❌ Fetch error:', error);
    }
}

// Test 3: Test non-streaming endpoint để so sánh
export async function testNonStreamingEndpoint(message: string = 'Hello, test') {
    if (typeof window === 'undefined') {
        console.log('❌ Chỉ chạy được trên browser');
        return;
    }

    const { getSession } = await import('next-auth/react');
    const session = await getSession();
    const token = session?.accessToken;

    if (!token) {
        console.error('❌ Không có access token!');
        return;
    }

    let baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    if (!baseURL.endsWith('/api')) {
        baseURL = baseURL.replace(/\/$/, '') + '/api';
    }

    console.log('=== NON-STREAMING TEST ===');

    try {
        const startTime = Date.now();

        const response = await fetch(`${baseURL}/ai/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            credentials: 'include',
            body: JSON.stringify({
                message,
                model: 'gemini-2.0-flash-exp',
                autoSave: true,
            }),
        });

        const endTime = Date.now();
        const data = await response.json();

        console.log('Response status:', response.status);
        console.log('Time taken:', endTime - startTime, 'ms');
        console.log('Response:', data);

    } catch (error) {
        console.error('❌ Error:', error);
    }
}

// Export để sử dụng trong browser console
if (typeof window !== 'undefined') {
    (window as any).testSession = testSession;
    (window as any).testStreamingEndpoint = testStreamingEndpoint;
    (window as any).testNonStreamingEndpoint = testNonStreamingEndpoint;

    console.log('=== STREAMING TEST FUNCTIONS LOADED ===');
    console.log('Sử dụng:');
    console.log('  testSession() - Kiểm tra session và token');
    console.log('  testStreamingEndpoint("your message") - Test streaming');
    console.log('  testNonStreamingEndpoint("your message") - Test non-streaming');
}
