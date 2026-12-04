FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY packages/shared-contracts/package.json packages/shared-contracts/
COPY apps/api-gateway/package.json apps/api-gateway/

RUN npm install --workspace=packages/shared-contracts --workspace=apps/api-gateway

COPY packages/shared-contracts packages/shared-contracts
COPY apps/api-gateway apps/api-gateway

RUN npm run build --workspace=packages/shared-contracts
RUN npm run build --workspace=apps/api-gateway

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-contracts/dist ./packages/shared-contracts/dist
COPY --from=builder /app/packages/shared-contracts/package.json ./packages/shared-contracts/package.json
COPY --from=builder /app/apps/api-gateway/dist ./apps/api-gateway/dist
COPY --from=builder /app/apps/api-gateway/package.json ./apps/api-gateway/package.json

EXPOSE 3000
CMD ["node", "apps/api-gateway/dist/main.js"]
