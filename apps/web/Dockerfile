# ============================================================
# CampaignOS Web — Production Dockerfile (Next.js standalone)
# Uses Next.js standalone output for minimal production image
# ============================================================

# ── Stage 1: Install dependencies ────────────────────────────
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy workspace root files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY tsconfig.base.json ./

# Copy all package.json files (workspace resolution)
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
COPY packages/ui/package.json ./packages/ui/

RUN pnpm install --frozen-lockfile

# ── Stage 2: Build ───────────────────────────────────────────
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build environment variables (build-time only)
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=$NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

RUN pnpm turbo build --filter=@campaignos/web...

# ── Stage 3: Production ─────────────────────────────────────
FROM node:20-alpine AS runner
RUN apk add --no-cache dumb-init

RUN addgroup --system --gid 1001 campaignos && \
    adduser --system --uid 1001 --ingroup campaignos web

WORKDIR /app

# Copy Next.js standalone output
COPY --from=builder --chown=web:campaignos /app/apps/web/.next/standalone ./
COPY --from=builder --chown=web:campaignos /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=web:campaignos /app/apps/web/public ./apps/web/public

USER web

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

EXPOSE 3000

CMD ["dumb-init", "node", "apps/web/server.js"]
