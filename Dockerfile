# One file builds both apps: `--target server` or `--target web`.
FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS deps
COPY package.json yarn.lock ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/typescript-config/package.json packages/typescript-config/
RUN yarn install --frozen-lockfile --network-timeout 600000

FROM deps AS server-build
COPY tsconfig.json ./
COPY packages ./packages
COPY apps/server ./apps/server
RUN cd apps/server && yarn build

FROM deps AS web-build
ENV NEXT_TELEMETRY_DISABLED=1
COPY tsconfig.json ./
COPY packages ./packages
COPY apps/web ./apps/web
RUN cd apps/web && yarn build

FROM base AS server
ENV NODE_ENV=production
COPY --from=server-build /app/node_modules ./node_modules
COPY --from=server-build /app/apps/server ./apps/server
WORKDIR /app/apps/server
USER node
EXPOSE 8000
CMD ["node", "dist/index.js"]

FROM base AS web
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=web-build /app/apps/web/.next/standalone ./
COPY --from=web-build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-build /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
