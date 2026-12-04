FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl

COPY package.json tsconfig.base.json ./
COPY packages/shared-contracts/package.json packages/shared-contracts/
COPY apps/ms-catalogo/package.json apps/ms-catalogo/

RUN npm install --workspace=packages/shared-contracts --workspace=apps/ms-catalogo

COPY packages/shared-contracts packages/shared-contracts
COPY apps/ms-catalogo apps/ms-catalogo

RUN npm run build --workspace=packages/shared-contracts
RUN npm run prisma:generate --workspace=apps/ms-catalogo
RUN npm run build --workspace=apps/ms-catalogo

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-contracts/dist ./packages/shared-contracts/dist
COPY --from=builder /app/packages/shared-contracts/package.json ./packages/shared-contracts/package.json
COPY --from=builder /app/apps/ms-catalogo/node_modules/.prisma ./apps/ms-catalogo/node_modules/.prisma
COPY --from=builder /app/apps/ms-catalogo/dist ./apps/ms-catalogo/dist
COPY --from=builder /app/apps/ms-catalogo/prisma ./apps/ms-catalogo/prisma
COPY --from=builder /app/apps/ms-catalogo/package.json ./apps/ms-catalogo/package.json

EXPOSE 3002
CMD ["node", "apps/ms-catalogo/dist/main.js"]
