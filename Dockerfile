# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/

FROM base AS web
RUN npm ci --no-audit --no-fund
COPY shared shared
COPY client client
RUN npm run build -w client

FROM base AS deps
RUN npm ci --no-audit --no-fund --omit=dev --workspace server && npm cache clean --force

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=deps /app/ ./
COPY shared shared
COPY server/src server/src
COPY --from=web /app/client/dist client/dist
# Product media is mounted at run time; uploads persist in a volume owned by the app user.
RUN mkdir -p client/dist/media server/uploads && chown node:node server/uploads
USER node
WORKDIR /app/server
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "--import", "tsx", "src/index.ts"]
