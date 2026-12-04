FROM node:20-alpine

WORKDIR /app
RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm install

COPY . .

ENV DATABASE_URL="file:./dev.db"
ENV PORT=3000

RUN npx prisma generate
RUN npx prisma migrate deploy

EXPOSE 3000

CMD ["node", "server.js"]