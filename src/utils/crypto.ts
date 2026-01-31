/**
 * Crypto Utility
 * Mã hóa và giải mã dữ liệu nhạy cảm (tokens)
 */

// Secret key từ environment (fallback cho development)
const SECRET_KEY = process.env.NEXT_PUBLIC_CRYPTO_SECRET || 'appvip-platform-secret-key-2024';

/**
 * Chuyển string thành Uint8Array
 */
function stringToBytes(str: string): Uint8Array {
    return new TextEncoder().encode(str);
}

/**
 * Chuyển Uint8Array thành string
 */
function bytesToString(bytes: Uint8Array): string {
    return new TextDecoder().decode(bytes);
}

/**
 * Tạo key từ secret string (simple XOR-based for client-side)
 * Note: Đây là obfuscation, không phải encryption thực sự
 * Để bảo mật tốt hơn, nên dùng httpOnly cookie từ server
 */
function getKeyBytes(): Uint8Array {
    // Tạo key 256 bytes từ secret
    const keyBytes = new Uint8Array(256);
    const secretBytes = stringToBytes(SECRET_KEY);

    for (let i = 0; i < 256; i++) {
        keyBytes[i] = secretBytes[i % secretBytes.length] ^ (i * 17 + 31);
    }

    return keyBytes;
}

/**
 * Mã hóa string (XOR + Base64)
 */
export function encrypt(text: string): string {
    if (!text) return '';

    try {
        const textBytes = stringToBytes(text);
        const keyBytes = getKeyBytes();
        const encrypted = new Uint8Array(textBytes.length);

        for (let i = 0; i < textBytes.length; i++) {
            encrypted[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
        }

        // Convert to base64
        let binary = '';
        for (let i = 0; i < encrypted.length; i++) {
            binary += String.fromCharCode(encrypted[i]);
        }
        return btoa(binary);
    } catch (error) {
        console.error('Encryption error:', error);
        return '';
    }
}

/**
 * Giải mã string
 */
export function decrypt(encryptedText: string): string {
    if (!encryptedText) return '';

    try {
        // Decode from base64
        const binary = atob(encryptedText);
        const encrypted = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            encrypted[i] = binary.charCodeAt(i);
        }

        const keyBytes = getKeyBytes();
        const decrypted = new Uint8Array(encrypted.length);

        for (let i = 0; i < encrypted.length; i++) {
            decrypted[i] = encrypted[i] ^ keyBytes[i % keyBytes.length];
        }

        return bytesToString(decrypted);
    } catch (error) {
        console.error('Decryption error:', error);
        return '';
    }
}

/**
 * Kiểm tra xem string có được mã hóa không
 */
export function isEncrypted(text: string): boolean {
    if (!text) return false;

    try {
        // Try to decode base64
        const decoded = atob(text);
        // Check if it looks like binary data
        return decoded.length > 0 && !/^[\x20-\x7E]*$/.test(decoded);
    } catch {
        return false;
    }
}
