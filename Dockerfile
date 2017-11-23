FROM node:8-alpine

LABEL maintainer="Kevin Ng"
LABEL org.opencontainers.image.title="reliable-webhooks"
LABEL org.opencontainers.image.description="Outbound webhook delivery with retries"
LABEL org.opencontainers.image.version="0.1.0"

WORKDIR /app

COPY package.json ./
COPY package-lock.json ./
# Install all deps for tsc, then prune devDependencies after build.
RUN npm install --production=false

COPY tsconfig.json ./
COPY types ./types
COPY src ./src
COPY migrations ./migrations

RUN npm run build && npm prune --production

ENV NODE_ENV=production
ENV ADMIN_HTTP=1
ENV PORT=3000

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||3000)+'/health',function(r){process.exit(r.statusCode===200?0:1)}).on('error',function(){process.exit(1)})"

# Default command runs the CLI entrypoint; set ADMIN_HTTP=1 to expose /health.
# Healthcheck hits /health on the configured PORT (defaults to 3000).
CMD ["node", "dist/main.js"]
