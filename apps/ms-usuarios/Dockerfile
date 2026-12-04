FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl

COPY package.json tsconfig.base.json ./
COPY packages/shared-contracts/package.json packages/shared-contracts/
COPY apps/ms-usuarios/package.json apps/ms-usuarios/

RUN npm install --workspace=packages/shared-contracts --workspace=apps/ms-usuarios

COPY packages/shared-contracts packages/shared-contracts
COPY apps/ms-usuarios apps/ms-usuarios

RUN npm run build --workspace=packages/shared-contracts
RUN npm run prisma:generate --workspace=apps/ms-usuarios
RUN npm run build --workspace=apps/ms-usuarios

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-contracts/dist ./packages/shared-contracts/dist
COPY --from=builder /app/packages/shared-contracts/package.json ./packages/shared-contracts/package.json
COPY --from=builder /app/apps/ms-usuarios/node_modules/.prisma ./apps/ms-usuarios/node_modules/.prisma
COPY --from=builder /app/apps/ms-usuarios/dist ./apps/ms-usuarios/dist
COPY --from=builder /app/apps/ms-usuarios/prisma ./apps/ms-usuarios/prisma
COPY --from=builder /app/apps/ms-usuarios/package.json ./apps/ms-usuarios/package.json

EXPOSE 3001
CMD ["node", "apps/ms-usuarios/dist/main.js"]
