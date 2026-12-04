FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json ./
COPY apps/frontend/package.json apps/frontend/

RUN npm install --workspace=apps/frontend

COPY apps/frontend apps/frontend

ARG VITE_API_BASE_URL=http://localhost:3000/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build --workspace=apps/frontend

FROM nginx:1.27-alpine AS runner
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
