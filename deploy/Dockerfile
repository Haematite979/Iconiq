# iconiq — production image: single-file client + zero-dependency Node server
FROM node:24-alpine
WORKDIR /app
RUN apk add --no-cache curl
COPY download/server/server.js ./
COPY download/server/data ./data
ENV NODE_ENV=production
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD curl -sf http://127.0.0.1:8787/ || exit 1
CMD ["node", "server.js"]
