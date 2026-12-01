FROM node:22-alpine AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --chown=node:node app.js ./app.js
COPY --chown=node:node lib ./lib
COPY --chown=node:node styles ./styles
COPY --chown=node:node config.json ./config.json
COPY --chown=node:node sites ./sites
COPY --chown=node:node data ./data
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD node -e "require('node:http').get('http://127.0.0.1:'+(process.env.HEALTH_PORT||3000)+'/healthz',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
CMD ["node", "--watch", "--watch-path=/app/sites", "--watch-path=/app/lib", "--watch-path=/app/styles", "app.js"]
