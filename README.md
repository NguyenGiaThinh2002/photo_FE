# Appvip - Frontend

Frontend cho hệ thống Appvip thương mại với các tính năng Chat, Image và Video Generation.

## 🚀 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **State Management**: Zustand
- **Form Handling**: React Hook Form + Zod
- **HTTP Client**: Axios
- **Icons**: Lucide React
- **Notifications**: React Hot Toast

## 📁 Cấu trúc thư mục

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Landing page
│   │   ├── login/             # Login page
│   │   ├── register/          # Register page
│   │   └── dashboard/         # Dashboard (protected)
│   │       ├── layout.tsx     # Dashboard layout
│   │       ├── page.tsx       # Dashboard home
│   │       ├── ai/
│   │       │   ├── chat/      # Chat AI
│   │       │   ├── image/     # Image generation
│   │       │   └── video/     # Video generation
│   │       ├── history/
│   │       │   ├── chat/      # Chat history
│   │       │   ├── image/     # Image history
│   │       │   └── video/     # Video history
│   │       └── billing/       # Billing page
│   ├── components/            # Reusable components
│   │   ├── Loading.tsx
│   │   ├── Navbar.tsx
│   │   ├── Sidebar.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── UsageCard.tsx
│   │   ├── ChatBox.tsx
│   │   ├── Button.tsx
│   │   └── Input.tsx
│   ├── services/              # API services
│   │   ├── api.ts
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── ai.service.ts
│   │   ├── history.service.ts
│   │   └── billing.service.ts
│   ├── stores/                # Zustand stores
│   │   └── auth.store.ts
│   ├── hooks/                 # Custom hooks
│   │   └── useAuth.ts
│   ├── types/                 # TypeScript types
│   │   ├── user.type.ts
│   │   ├── chat.type.ts
│   │   ├── usage.type.ts
│   │   └── api.type.ts
│   └── utils/                 # Utility functions
│       ├── auth.ts
│       └── helpers.ts
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.mjs
└── .env.example
```

## ⚙️ Cài đặt

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Cấu hình environment

Copy `.env.example` thành `.env.local` và cập nhật các biến:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 3. Chạy development server

```bash
npm run dev
```

Ứng dụng sẽ chạy tại `http://localhost:3000`

## 🔐 Authentication

- Sử dụng JWT với HttpOnly Cookie
- Token refresh tự động khi hết hạn
- Axios interceptors xử lý auth headers
- Protected routes với `ProtectedRoute` component

## 📱 Các trang chính

### Public Pages
- `/` - Landing page
- `/login` - Đăng nhập
- `/register` - Đăng ký

### Protected Pages (Dashboard)
- `/dashboard` - Tổng quan
- `/dashboard/ai/chat` - Chat với AI
- `/dashboard/ai/image` - Tạo hình ảnh AI
- `/dashboard/ai/video` - Tạo video AI
- `/dashboard/history/chat` - Lịch sử chat
- `/dashboard/history/image` - Lịch sử hình ảnh
- `/dashboard/history/video` - Lịch sử video
- `/dashboard/billing` - Thanh toán & gói đăng ký

## 🎨 Components

### Button
```tsx
<Button variant="primary" size="lg" isLoading={loading}>
  Click me
</Button>
```

### Input
```tsx
<Input
  label="Email"
  type="email"
  leftIcon={<Mail />}
  error="Invalid email"
  {...register('email')}
/>
```

### Loading
```tsx
<Loading size="lg" />
<PageLoading />
<Skeleton className="h-10 w-full" />
```

### UsageCard
```tsx
<UsageCard
  title="Token Usage"
  used={5000}
  limit={10000}
  unit="tokens"
/>
```

## 🔧 Scripts

```bash
# Development
npm run dev

# Build
npm run build

# Start production
npm start

# Lint
npm run lint
```

## 📝 Notes

- API được proxy qua Next.js rewrites để tránh CORS
- State được lưu trong sessionStorage (không phải localStorage) để bảo mật hơn
- Responsive design hỗ trợ mobile và desktop
