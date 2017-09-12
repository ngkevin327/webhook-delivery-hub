FROM node:8-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --production=false

COPY tsconfig.json ./
COPY src ./src
COPY migrations ./migrations

RUN npm run build && npm prune --production

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "dist/main.js"]
