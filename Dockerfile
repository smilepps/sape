FROM node:22-alpine
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY package.json package-lock.json* ./
RUN apk add --no-cache python3 make g++ && npm install --include=dev
COPY . .
RUN npm run build
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD node -e "import('node:http').then(h=>h.get('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/_health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1)))"
CMD ["node", ".output/server/index.mjs"]
