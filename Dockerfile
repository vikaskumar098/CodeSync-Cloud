# Stage 1: Build the Frontend SPA
# Pin image digest in CI/CD before production releases
FROM node:20-alpine AS frontend-builder

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# Stage 2: Production Backend Runtime
FROM node:20-alpine AS runtime

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

WORKDIR /app

# Omit devDependencies and optional native LevelDB bindings (not used unless YPERSISTENCE is set)
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --omit=optional && npm cache clean --force

COPY backend/server.js backend/execution.js backend/voiceSignaling.js backend/workspaces.js ./
COPY --from=frontend-builder /app/dist ./public

# Run as non-root built-in node user
RUN chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
