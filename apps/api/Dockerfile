# ============================================================
# CampaignOS API — Production Dockerfile (multi-stage)
# Base: Node 20 Alpine for minimal image size
# ============================================================

# ── Stage 1: Install dependencies ────────────────────────────
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy workspace root files for pnpm install
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY tsconfig.base.json ./

# Copy all package.json files (needed for workspace resolution)
COPY apps/api/package.json ./apps/api/
COPY packages/shared/package.json ./packages/shared/
COPY packages/agents/package.json ./packages/agents/
COPY packages/db/package.json ./packages/db/
COPY packages/llm-router/package.json ./packages/llm-router/
COPY packages/mcp-bus/package.json ./packages/mcp-bus/
COPY packages/memory/package.json ./packages/memory/
COPY packages/rag/package.json ./packages/rag/

RUN pnpm install --frozen-lockfile

# ── Stage 2: Build ───────────────────────────────────────────
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY . .

# Build all workspace packages (turbo handles dependency order)
RUN pnpm turbo build --filter=@campaignos/api...

# ── Stage 3: Production ─────────────────────────────────────
FROM node:20-alpine AS runner
RUN apk add --no-cache dumb-init

# Non-root user for security
RUN addgroup --system --gid 1001 campaignos && \
    adduser --system --uid 1001 --ingroup campaignos api

WORKDIR /app

# Copy built output
COPY --from=builder --chown=api:campaignos /app/apps/api/dist ./dist
COPY --from=builder --chown=api:campaignos /app/apps/api/package.json ./package.json
COPY --from=builder --chown=api:campaignos /app/node_modules ./node_modules
COPY --from=builder --chown=api:campaignos /app/packages ./packages

USER api

ENV NODE_ENV=production
ENV API_PORT=4000

EXPOSE 4000

# dumb-init handles PID 1 reaping and signal forwarding
CMD ["dumb-init", "node", "dist/main.js"]
