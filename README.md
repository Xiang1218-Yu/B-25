# V0 国内版全栈脚手架

这是一个 V0 风格的前后端分离模板，前端使用 Vite + React + TypeScript + Tailwind CSS + Ant Design，后端使用 Node.js + Express + TypeScript，并通过后端代理避免在前端暴露 LLM API 密钥。

## 项目结构

```
project/
├─ frontend/          # 前端（Vite + React + TS + Tailwind + AntD，响应式 375px / 1200px）
│  ├─ src/components
│  ├─ src/pages
│  └─ src/utils
├─ backend/           # 后端（Express + TS，CORS + LLM 代理）
│  └─ src/utils/llm.ts
└─ docker-compose.yml # 前后端一键启动
```

## 环境依赖
- Node.js 20+
- pnpm（推荐，Node 自带 corepack 可启用）

## 安装与启动

### 前端
```
cd frontend
pnpm install
pnpm dev        # 本地开发（默认 5173 端口）
pnpm build      # 构建产物
pnpm preview    # 预览构建（3000 端口）
```
可通过环境变量 `VITE_API_BASE_URL` 指向后端代理（默认 http://localhost:4000）。

### 后端
```
cd backend
pnpm install
pnpm dev        # 开发模式（热重载）
pnpm build && pnpm start  # 生产模式
```
需要配置环境变量：
- `PORT`：服务端口，默认 4000
- `LLM_API_URL`：实际 LLM 接口地址（必填，若未配置或保持示例值则返回 mock 数据）
- `LLM_API_KEY`：LLM API 密钥（可选，根据接口需求）

### Docker Compose
在项目根目录执行：
```
docker-compose build
LLM_API_URL=https://api.example.com/v1/generate \
LLM_API_KEY=your-key \
docker-compose up
```
- 前端：`http://localhost:3000`，已通过 `VITE_API_BASE_URL` 连接后端
- 后端：`http://localhost:4000`，暴露 `/api/gen-code` 与 `/health`

## 说明
- Tailwind 已配置自定义响应式断点：`mobile (375px)` 与 `desktop (1200px)`，可通过类名 `mobile:`、`desktop:` 使用。
- 通过 `vite-plugin-imp` 自动按需引入 Ant Design 组件样式。
- 后端提供 `/api/gen-code` 路由，将前端请求转发至 `LLM_API_URL`，避免在浏览器暴露密钥。
