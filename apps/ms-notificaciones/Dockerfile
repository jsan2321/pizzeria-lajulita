FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl

COPY package.json tsconfig.base.json ./
COPY packages/shared-contracts/package.json packages/shared-contracts/
COPY apps/ms-notificaciones/package.json apps/ms-notificaciones/

RUN npm install --workspace=packages/shared-contracts --workspace=apps/ms-notificaciones

COPY packages/shared-contracts packages/shared-contracts
COPY apps/ms-notificaciones apps/ms-notificaciones

RUN npm run build --workspace=packages/shared-contracts
RUN npm run prisma:generate --workspace=apps/ms-notificaciones
RUN npm run build --workspace=apps/ms-notificaciones

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-contracts/dist ./packages/shared-contracts/dist
COPY --from=builder /app/packages/shared-contracts/package.json ./packages/shared-contracts/package.json
COPY --from=builder /app/apps/ms-notificaciones/node_modules/.prisma ./apps/ms-notificaciones/node_modules/.prisma
COPY --from=builder /app/apps/ms-notificaciones/dist ./apps/ms-notificaciones/dist
COPY --from=builder /app/apps/ms-notificaciones/prisma ./apps/ms-notificaciones/prisma
COPY --from=builder /app/apps/ms-notificaciones/package.json ./apps/ms-notificaciones/package.json

EXPOSE 3004
CMD ["node", "apps/ms-notificaciones/dist/main.js"]
