FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
COPY server.js openapi.json ./
RUN mkdir -p /data/uploads && chown -R node:node /data /app
USER node
EXPOSE 7000
HEALTHCHECK --interval=15s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:7000/system/health || exit 1
CMD ["node", "server.js"]
