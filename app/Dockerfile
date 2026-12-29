# Base images are pinned by digest, so a rebuild cannot silently change them.
# Update the digests regularly to pick up security fixes.
FROM node:24-trixie-slim@sha256:fc3d17e5f2086c620cceb5410af6a7b1e44e6e3079865fbd991101784c896fe6 AS base
WORKDIR /app
COPY package.json package-lock.json ./

FROM base AS build
RUN npm ci --no-audit --no-fund
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM base AS production-dependencies
RUN npm ci --omit=dev --no-audit --no-fund

# Contains Node.js but no shell, package manager or other tools.
FROM gcr.io/distroless/nodejs24-debian13:nonroot@sha256:5fdb66b60fd1637afb585b529db7d4a3c58df77d6deecae93e6fb918844497fe AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=3000

# Files stay owned by root, so the application cannot modify its own code.
COPY package.json ./
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY migrations ./migrations
# Lets the API verify RDS servers. Used when DB_SSL_CA_PATH points to it.
COPY certs ./certs

# Numeric, so platforms can verify that it is not root.
USER 65532:65532
EXPOSE 3000

# ECS ignores this instruction. The same command must be set in the task definition.
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --start-interval=1s --retries=3 \
  CMD ["/nodejs/bin/node", "dist/healthcheck.js"]

# The base image's entrypoint is node.
CMD ["dist/server.js"]
