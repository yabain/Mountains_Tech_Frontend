# Étape 1 : build Angular + SSR
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Étape 2 : runtime minimal
FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000

COPY --from=build /app/dist/mountains-tech ./dist/mountains-tech

EXPOSE 4000
USER node
CMD ["node", "dist/mountains-tech/server/server.mjs"]
