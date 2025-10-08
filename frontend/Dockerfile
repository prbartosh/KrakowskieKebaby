FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
RUN chown -R appuser:appgroup /app

COPY . .

USER appuser

CMD ["npm", "run", "dev"]
