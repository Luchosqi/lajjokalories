FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY next.config.ts tsconfig.json ./
COPY src ./src
COPY public ./public
COPY deploy/migrate.mjs ./deploy/
RUN ./node_modules/.bin/esbuild src/server/identity/invite.ts deploy/migrate.mjs \
    --bundle --platform=node --outdir=/cli --outbase=. && npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /cli/src/server/identity/invite.js ./invite.cjs
COPY --from=build /cli/deploy/migrate.js ./migrate.cjs
USER node
CMD ["node", "server.js"]
