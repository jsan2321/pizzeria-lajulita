FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl

COPY package.json tsconfig.base.json ./
COPY packages/shared-contracts/package.json packages/shared-contracts/
COPY apps/ms-pedidos/package.json apps/ms-pedidos/

RUN npm install --workspace=packages/shared-contracts --workspace=apps/ms-pedidos

COPY packages/shared-contracts packages/shared-contracts
COPY apps/ms-pedidos apps/ms-pedidos

RUN npm run build --workspace=packages/shared-contracts
RUN npm run prisma:generate --workspace=apps/ms-pedidos
RUN npm run build --workspace=apps/ms-pedidos

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-contracts/dist ./packages/shared-contracts/dist
COPY --from=builder /app/packages/shared-contracts/package.json ./packages/shared-contracts/package.json
COPY --from=builder /app/apps/ms-pedidos/node_modules/.prisma ./apps/ms-pedidos/node_modules/.prisma
COPY --from=builder /app/apps/ms-pedidos/dist ./apps/ms-pedidos/dist
COPY --from=builder /app/apps/ms-pedidos/prisma ./apps/ms-pedidos/prisma
COPY --from=builder /app/apps/ms-pedidos/package.json ./apps/ms-pedidos/package.json

EXPOSE 3003
CMD ["node", "apps/ms-pedidos/dist/main.js"]
