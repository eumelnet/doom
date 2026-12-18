FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY game.js synth.js ./
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY index.html /usr/share/nginx/html/index.html
COPY --from=build /app/browser.js /usr/share/nginx/html/browser.js
# Beim Start die eigene DOOM.WAD schreibgeschützt unter /usr/share/nginx/html/DOOM.WAD einbinden.
EXPOSE 8080
