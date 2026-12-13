# Hosted demo image (Render free tier or any Docker host).
FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run web:build
ENV NODE_ENV=production EXPO_SEND_MODE=dryrun AGENT_PROVIDER=sarvam AGENT_FALLBACK=gemini STT_PROVIDER=sarvam
EXPOSE 10000
CMD ["sh", "deploy/start.sh"]
