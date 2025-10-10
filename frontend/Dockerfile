FROM node:24-alpine3.21

WORKDIR /app

COPY package*.json ./

RUN chown -R node:node /app

USER node

RUN npm install

COPY --chown=node:node . .

EXPOSE 5173

CMD ["npm","run","dev"]