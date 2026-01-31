# ================================
# Frontend Dockerfile - AppVip
# Domain: appvip.ai
# OPTIMIZED for faster builds
# ================================

# Stage 1: Dependencies
FROM node:20-alpine AS deps

# Install libc6-compat for Alpine compatibility
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies + sharp in one step
RUN npm ci && \
    npm install sharp --platform=linux --arch=x64 && \
    npm cache clean --force

# Stage 2: Builder
FROM node:20-alpine AS builder

# Install libc6-compat for build
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Copy dependencies from deps stage (includes sharp)
COPY --from=deps /app/node_modules ./node_modules

# Copy source files
COPY . .

# Set build-time environment variables
ARG NEXT_PUBLIC_API_URL=https://api.appvip.ai
ARG NEXTAUTH_URL=https://appvip.ai
ARG NEXTAUTH_SECRET=build-time-secret-replace-at-runtime

ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXTAUTH_URL=${NEXTAUTH_URL}
ENV NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Build the application
RUN npm run build

# Stage 3: Production runner (minimal)
FROM node:20-alpine AS runner

WORKDIR /app

# Install runtime dependencies including CA certificates for HTTPS
RUN apk add --no-cache curl libc6-compat ca-certificates && \
    update-ca-certificates

# Set production environment
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NEXT_SHARP_PATH=/app/node_modules/sharp
# Ensure Node.js uses system CA certificates
ENV NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt
ENV SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# Copy public folder
COPY --from=builder /app/public ./public

# Set correct permissions for prerender cache
RUN mkdir .next && chown nextjs:nodejs .next

# Copy standalone output (Next.js output file tracing)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy sharp from deps stage (for image optimization)
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/sharp ./node_modules/sharp

# Switch to non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Health check using curl - more reliable for Next.js
HEALTHCHECK --interval=30s --timeout=30s --start-period=60s --retries=5 \
    CMD curl -f http://127.0.0.1:3000/ || exit 1

# Start the application
CMD ["node", "server.js"]
