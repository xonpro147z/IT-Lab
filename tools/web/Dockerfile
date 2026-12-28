# docker build -t it-island . && docker run -p 3000:3000 -v it-island:/data -e THL_HOSTS=ten-mien-cua-truong it-island
FROM node:20-alpine
WORKDIR /app
COPY --chown=node:node . .
ENV PORT=3000 THL_DATA=/data
RUN mkdir -p /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 3000
HEALTHCHECK CMD wget -qO- http://127.0.0.1:3000/api/ping || exit 1
CMD ["node", "tools/web/start.js"]
