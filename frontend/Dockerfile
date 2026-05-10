FROM node:20-alpine
WORKDIR /app
RUN corepack enable
COPY package.json tsconfig.json tsconfig.node.json tailwind.config.ts postcss.config.cjs vite.config.ts index.html ./
COPY src ./src
RUN pnpm install --prefer-frozen-lockfile || pnpm install --no-frozen-lockfile
RUN pnpm build
EXPOSE 3000
CMD ["pnpm", "preview", "--host", "0.0.0.0", "--port", "3000"]
