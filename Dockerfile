FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server.js ./
COPY src ./src

# Not root: `node` (uid 1000) ships with the official image.
USER node

EXPOSE 5000
CMD ["node", "server.js"]
