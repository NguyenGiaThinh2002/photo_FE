# Production Deployment Guide

## Cấu hình Authentication & Session cho Production

### 1. Environment Variables

Thêm các biến môi trường sau vào file `.env.production`:

```bash
# NextAuth Configuration
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-super-secret-key-at-least-32-characters

# API URL
API_URL=https://api.your-domain.com
NEXT_PUBLIC_API_URL=https://api.your-domain.com

# Cookie Domain (optional - tự động detect từ NEXTAUTH_URL)
# Chỉ set nếu muốn share cookie giữa subdomains
# COOKIE_DOMAIN=.your-domain.com

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

### 2. Cookie Configuration

Cookies được cấu hình tự động dựa trên environment:

| Setting | Development | Production |
|---------|-------------|------------|
| HttpOnly | ✅ | ✅ |
| Secure | ❌ | ✅ |
| SameSite | lax | lax |
| Domain | undefined (current domain) | Auto-detect từ NEXTAUTH_URL |

**Cookie Names in Production:**
- Session Token: `__Secure-next-auth.session-token`
- Callback URL: `__Secure-next-auth.callback-url`
- CSRF Token: `__Host-next-auth.csrf-token`

### 3. Session & Token Configuration

```typescript
// Cấu hình mặc định trong src/config/auth.config.ts
SESSION_CONFIG = {
    strategy: 'jwt',      // JWT strategy cho serverless
    maxAge: 7 * 24 * 60 * 60,    // 7 ngày
    updateAge: 24 * 60 * 60,      // Update session mỗi 24h
};

TOKEN_CONFIG = {
    accessTokenExpiry: 15 * 60 * 1000,   // 15 phút
    refreshTokenExpiry: 7 * 24 * 60 * 60 * 1000,  // 7 ngày
    refreshBuffer: 5 * 60 * 1000,         // Refresh trước 5 phút
    refreshInterval: 30 * 1000,           // Kiểm tra mỗi 30s
    maxRefreshRetries: 3,                 // Max 3 lần retry
};
```

### 4. Token Refresh Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Token Refresh Flow                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────┐     ┌──────────┐     ┌──────────┐            │
│  │  Request │────▶│  Check   │────▶│  Token   │            │
│  │          │     │  Token   │     │  Valid?  │            │
│  └──────────┘     └──────────┘     └────┬─────┘            │
│                                         │                   │
│                        ┌────────────────┼────────────────┐  │
│                        │                │                │  │
│                        ▼                ▼                ▼  │
│                   ┌────────┐      ┌──────────┐    ┌───────┐│
│                   │  Yes   │      │ Expiring │    │  No   ││
│                   │        │      │ (< 5min) │    │       ││
│                   └───┬────┘      └────┬─────┘    └───┬───┘│
│                       │                │              │     │
│                       ▼                ▼              ▼     │
│                  ┌────────┐     ┌──────────┐   ┌──────────┐│
│                  │Proceed │     │ Refresh  │   │  Force   ││
│                  │Request │     │  Token   │   │ Refresh  ││
│                  └────────┘     └────┬─────┘   └────┬─────┘│
│                                      │              │       │
│                        ┌─────────────┼──────────────┘       │
│                        │             │                      │
│                        ▼             ▼                      │
│                   ┌──────────┐  ┌──────────┐                │
│                   │ Success? │  │ Retry w/ │                │
│                   │          │──│ Backoff  │                │
│                   └────┬─────┘  └──────────┘                │
│                        │                                    │
│            ┌───────────┴───────────┐                        │
│            │                       │                        │
│            ▼                       ▼                        │
│       ┌────────┐             ┌──────────┐                   │
│       │  Yes   │             │   No     │                   │
│       │        │             │ (3 tries)│                   │
│       └───┬────┘             └────┬─────┘                   │
│           │                       │                         │
│           ▼                       ▼                         │
│      ┌──────────┐           ┌──────────┐                    │
│      │ Continue │           │ Sign Out │                    │
│      │ Request  │           │ Redirect │                    │
│      └──────────┘           └──────────┘                    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 5. Security Headers (Production Only)

Middleware tự động thêm các security headers:

```
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: (configured)
```

### 6. Protected Routes

Routes được bảo vệ tự động:

```typescript
PROTECTED_ROUTES = {
    authenticated: ['/dashboard', '/payment', '/settings'],
    admin: ['/admin'],
    authPages: ['/login', '/register'],  // Redirect nếu đã login
    public: ['/', '/about', '/pricing'],
};
```

### 7. Exponential Backoff

Khi refresh token fail, hệ thống tự động retry với exponential backoff:

| Retry # | Delay |
|---------|-------|
| 1 | ~1s |
| 2 | ~2s |
| 3 | ~4s |
| Max | 30s |

*Có jitter ±25% để tránh thundering herd*

### 8. Multi-domain/Subdomain Setup

Nếu cần share session giữa các subdomain:

```bash
# .env.production
COOKIE_DOMAIN=.your-domain.com
```

Điều này cho phép:
- `app.your-domain.com`
- `admin.your-domain.com`
- `api.your-domain.com`

Đều có thể truy cập cùng session cookie.

### 9. Troubleshooting

#### Token bị văng liên tục
- Kiểm tra `NEXTAUTH_SECRET` giống nhau giữa các instances
- Kiểm tra clock sync giữa servers
- Kiểm tra refresh token endpoint hoạt động

#### Cookie không được set
- Kiểm tra HTTPS đã được enable
- Kiểm tra CORS settings
- Kiểm tra SameSite policy

#### Session không persist
- Kiểm tra `NEXTAUTH_URL` đúng domain
- Kiểm tra `COOKIE_DOMAIN` nếu dùng subdomain
- Kiểm tra browser không chặn 3rd-party cookies

### 10. Monitoring

Theo dõi các metrics:
- Token refresh success/failure rate
- Session duration
- 401 errors
- Redirect to login count

---

## Backend Configuration

Đảm bảo backend cũng được cấu hình tương ứng:

```javascript
// backend/.env
JWT_ACCESS_SECRET=your-access-secret
JWT_REFRESH_SECRET=your-refresh-secret
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

// CORS configuration
FRONTEND_URL=https://your-domain.com
```

```javascript
// backend/src/controllers/auth.controller.js
const getRefreshTokenCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    expires: getRefreshTokenCookieExpiry(),
    path: '/api/auth',
    // domain: '.your-domain.com' // nếu cần cross-subdomain
});
```
