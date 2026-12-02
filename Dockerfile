# syntax=docker/dockerfile:1
# SRIIF portal: Next.js standalone server + Prisma migrations. Needs DATABASE_URL and SESSION_SECRET at runtime.
ARG NODE_IMAGE=node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb

FROM ${NODE_IMAGE} AS deps
WORKDIR /src
ENV NEXT_TELEMETRY_DISABLED=1
# The postinstall step runs `prisma generate`, so the schema must be present before npm ci.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM deps AS build
COPY . .
# Inlined into the browser bundle at build time: talk to the API instead of browser storage.
ENV NEXT_PUBLIC_API=1 NODE_ENV=production
RUN npm run build

# Prisma CLI for `migrate deploy`, plus pg for the first-admin bootstrap, kept out of the app bundle.
FROM ${NODE_IMAGE} AS migrator
WORKDIR /migrator
RUN --mount=type=cache,target=/root/.npm \
    npm init -y >/dev/null && npm install --no-audit --no-fund --omit=dev prisma@7.10.1 dotenv@17.2.3 pg@8.23.1 \
    # The runtime has OpenSSL 3, so the OpenSSL 1.1 schema engine is never used.
    && rm -rf \
       node_modules/@prisma/engines/schema-engine-debian-openssl-1.1.x
COPY prisma.config.ts ./
COPY prisma ./prisma
COPY docker/bootstrap.mjs ./

FROM ${NODE_IMAGE} AS runtime
# Prisma's schema engine needs OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /src/.next/standalone ./
COPY --from=build --chown=node:node /src/.next/static ./.next/static
COPY --from=build --chown=node:node /src/public ./public
COPY --from=migrator --chown=node:node /migrator /migrator
RUN mkdir -p /app/uploads && chown node:node /app/uploads
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/entrypoint.sh
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=40s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
