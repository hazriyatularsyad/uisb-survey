FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY prisma ./prisma
COPY prisma.config.ts ./
RUN DATABASE_URL_UNPOOLED="postgresql://dummy:dummy@localhost:5432/dummy" npx prisma generate

COPY dist ./dist
COPY server ./server
COPY tsconfig.json tsconfig.server.json ./

ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

CMD ["npx", "tsx", "server/index.ts"]
