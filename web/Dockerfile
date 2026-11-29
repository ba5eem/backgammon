FROM node:22-bookworm-slim AS build
WORKDIR /workspace/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY src /workspace/src
COPY specs/NativeBackgammonEngine.ts /workspace/specs/NativeBackgammonEngine.ts
COPY web ./
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_APP_STORE_URL
ENV NEXT_PUBLIC_APP_STORE_URL=$NEXT_PUBLIC_APP_STORE_URL
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /workspace/web/.next/standalone ./
COPY --from=build --chown=node:node /workspace/web/.next/static ./web/.next/static
COPY --from=build --chown=node:node /workspace/web/public ./web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=4s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "web/server.js"]
