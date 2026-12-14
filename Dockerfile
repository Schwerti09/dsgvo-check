# Eigener Server mit lokalem Chrome (z. B. Hetzner, Standort Deutschland).
# Version des Images muss zur playwright-core-Version in package.json passen.
FROM mcr.microsoft.com/playwright:v1.66.0-noble
WORKDIR /app
ARG SITE_URL=http://localhost:8080
ENV NODE_ENV=production STORE=file DATA_DIR=/data PORT=8080 SITE_URL=$SITE_URL
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
RUN node build.mjs && mkdir -p /data && chown -R pwuser:pwuser /data
USER pwuser
EXPOSE 8080
VOLUME /data
CMD ["node", "server.mjs"]
