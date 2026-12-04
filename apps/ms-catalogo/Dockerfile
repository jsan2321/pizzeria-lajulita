FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY prisma ./prisma
RUN npm install --omit=dev && npx prisma generate
COPY dist ./dist
EXPOSE 3002
CMD ["node", "dist/main.js"]
