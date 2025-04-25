# ── Stage 1: Dependencies ───────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml .npmrc ./
RUN sh -c 'for i in 1 2 3; do \
  pnpm install --no-frozen-lockfile --fetch-retries=8 --fetch-retry-mintimeout=10000 --fetch-retry-maxtimeout=120000 --fetch-timeout=120000 && exit 0; \
  echo "pnpm install failed (attempt $i), retrying..."; \
  sleep 5; \
done; \
exit 1'

# ── Stage 2: Build ─────────────────────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV GATEWAY_URL=http://gateway-service:8080
ENV AUTH_SERVICE_URL=http://auth-service:8086/auth-service
RUN pnpm build

# ── Stage 3: Runtime ──────────────────────────────────────────
FROM node:20-alpine
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate
RUN addgroup -S lavanda && adduser -S lavanda -G lavanda

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV GATEWAY_URL=http://gateway-service:8080
ENV AUTH_SERVICE_URL=http://auth-service:8086/auth-service

COPY --from=build /app/package.json ./
COPY --from=build /app/pnpm-lock.yaml ./
COPY --from=build /app/.npmrc ./
COPY --from=build /app/next.config.mjs ./
COPY --from=build /app/public ./public
COPY --from=build /app/.next ./.next
COPY --from=build /app/node_modules ./node_modules

RUN chown -R lavanda:lavanda /app

USER lavanda
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/ || exit 1

CMD ["npm", "run", "start"]
