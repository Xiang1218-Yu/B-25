FROM node:20-alpine
WORKDIR /app
RUN corepack enable
COPY package.json tsconfig.json ./
COPY src ./src
RUN pnpm install --prefer-frozen-lockfile || pnpm install --no-frozen-lockfile
RUN pnpm build
EXPOSE 4000
CMD ["pnpm", "start"]
