FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat openssl && corepack enable pnpm

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/ ./packages/
RUN pnpm install --frozen-lockfile
COPY apps/backend/prisma ./apps/backend/prisma
RUN cd apps/backend && npx prisma generate || true

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm run build --filter=apps/backend...

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 keeperhub

COPY --from=builder --chown=keeperhub:nodejs /app/apps/backend/dist ./dist
COPY --from=builder --chown=keeperhub:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=keeperhub:nodejs /app/apps/backend/prisma ./prisma
COPY --from=builder --chown=keeperhub:nodejs /app/packages ./packages

USER keeperhub
EXPOSE 3001
ENV PORT=3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3001/health || exit 1

CMD ["node", "dist/index.js"]
