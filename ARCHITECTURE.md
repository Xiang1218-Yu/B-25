# V0 国内版全栈脚手架 — 架构设计分析

## 一、项目总体架构

本项目采用经典的前后端分离架构，通过 Docker Compose 实现一键编排部署。整体架构如下：

```
┌─────────────────────────────────────────────────────────┐
│                    Docker Compose 编排                    │
│                                                         │
│  ┌──────────────────────┐    ┌───────────────────────┐  │
│  │      Frontend        │    │       Backend          │  │
│  │  (Vite + React + TS) │───▶│  (Express + TS)       │  │
│  │  Port: 5173(开发) /  │HTTP│  Port: 4000           │  │
│  │       3000(生产)     │    │                       │  │
│  │  - Ant Design UI     │    │  - CORS 中间件        │  │
│  │  - Tailwind CSS      │    │  - JSON Body 解析     │  │
│  │  - 响应式断点        │    │  - LLM 代理转发       │──┼──▶ LLM API
│  │  - API Client        │    │  - 健康检查           │  │   (外部服务)
│  └──────────────────────┘    └───────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 核心设计理念

- **前后端分离**：前端负责 UI 渲染与用户交互，后端负责业务逻辑与外部 API 代理
- **密钥安全**：LLM API Key 仅存储在后端环境变量中，前端永远无法触及
- **容器化部署**：前后端各自独立 Dockerfile，通过 docker-compose 编排

### 前端端口说明

前端在不同环境下使用不同端口：

| 环境 | 端口 | 说明 |
|------|------|------|
| 本地开发 | **5173** | Vite Dev Server 默认端口（`vite.config.ts` 中 `server.port: 5173`），支持 HMR 热更新 |
| Docker 生产 | **3000** | 通过 `vite preview --host 0.0.0.0 --port 3000` 提供构建后的静态文件预览服务（`frontend/Dockerfile`），映射到宿主机 3000 端口 |

两个端口分别对应两种运行模式：开发时用 5173 获得即时热更新体验，生产构建后用 3000 提供稳定的静态资源服务。

---

## 二、前端架构设计

### 2.1 技术栈

| 层面 | 技术选型 | 说明 |
|------|---------|------|
| 构建工具 | Vite 5 | 极速 HMR，ESM 原生支持 |
| UI 框架 | React 18 | 函数组件 + Hooks 范式 |
| 类型系统 | TypeScript 5 | 严格模式，端到端类型安全 |
| UI 组件库 | Ant Design 5 | 企业级组件，按需加载样式 |
| CSS 方案 | Tailwind CSS 3 | 原子化 CSS，配合自定义断点 |
| 样式按需引入 | vite-plugin-imp | 自动按需引入 Ant Design 组件样式 |

### 2.2 目录结构

```
frontend/src/
├── components/          # 可复用组件
│   └── HighlightCard.tsx
├── pages/               # 页面组件
│   └── Home.tsx
├── utils/               # 工具函数
│   └── client.ts        # API 请求客户端
├── App.tsx              # 根组件
├── main.tsx             # 应用入口
├── index.css            # 全局样式（Tailwind 指令）
└── vite-env.d.ts        # Vite 类型声明
```

### 2.3 关键设计细节

**响应式断点体系**（`tailwind.config.ts`）：

```
screens: {
  mobile: '375px',    // 移动端适配
  desktop: '1200px'   // 桌面端适配
}
```

通过 `mobile:` 和 `desktop:` 前缀类名实现响应式布局，而非传统的 `sm/md/lg/xl` 断点，更贴合国内移动优先的设计习惯。

**Ant Design 按需加载**（`vite.config.ts`）：

```typescript
vitePluginImp({
  libList: [{
    libName: 'antd',
    style: (name) => `antd/es/${name}/style`
  }]
})
```

只在引入组件时自动加载对应样式，避免全量引入 antd CSS 导致包体积膨胀。

**状态管理**：采用 React 内置 `useState` 管理页面级状态（prompt、loading、result、error），未引入额外状态管理库，保持轻量。

---

## 三、后端架构设计

### 3.1 技术栈

| 层面 | 技术选型 | 说明 |
|------|---------|------|
| 运行时 | Node.js 20+ | 事件驱动，适合 I/O 密集型代理（Dockerfile 使用 node:20-alpine） |
| Web 框架 | Express 4 | 成熟稳定，中间件生态丰富 |
| 类型系统 | TypeScript 5 | strict 模式，与前端共享类型约束 |
| HTTP 客户端 | Axios | 请求转发至 LLM API |
| 开发工具 | tsx (watch) | 开发模式热重载，无需手动编译 |
| 配置管理 | dotenv | 环境变量加载 |

### 3.2 目录结构

```
backend/src/
├── utils/
│   └── llm.ts           # LLM 请求转发逻辑
└── index.ts             # 应用入口 + 路由定义
```

### 3.3 API 设计

| 路由 | 方法 | 功能 | 请求体 | 响应 |
|------|------|------|--------|------|
| `/health` | GET | 健康检查 | — | `{ status: "ok" }` |
| `/api/gen-code` | POST | LLM 代码生成代理 | `{ prompt, options }` | LLM 响应数据或 Mock 数据 |

### 3.4 中间件链

```
请求 → CORS 中间件 → JSON Body 解析（限 1MB） → 路由处理
```

- **CORS**：`origin: true, credentials: true`，允许跨域携带凭证
- **Body 限制**：`express.json({ limit: '1mb' })`，防止超大请求体攻击

### 3.5 LLM 代理转发逻辑（`utils/llm.ts`）

```
请求到达 → 检查 LLM_API_URL 是否有效
         → 无效/占位符 → 返回 Mock 数据（开发友好）
         → 有效 → 构造请求（注入 Bearer Token）→ 转发至 LLM API → 返回结果
```

关键设计：
- **Mock 降级**：当 `LLM_API_URL` 未配置或为占位符时，自动返回 Mock 响应，开发阶段无需真实 LLM 服务
- **密钥注入**：API Key 仅在后端组装到 `Authorization: Bearer` 头中，前端完全无感知

---

## 四、前后端分离机制

### 4.1 通信方式

前后端通过 **RESTful HTTP API** 通信，使用 JSON 作为数据交换格式。

**前端请求客户端**（`frontend/src/utils/client.ts`）：

```
requestCode(prompt, options)
  → POST ${API_BASE}/api/gen-code
  → Headers: Content-Type: application/json
  → Body: { prompt, options }
  → Response: JSON 数据
```

**后端 API 端点**（`backend/src/index.ts`）：

```
POST /api/gen-code
  → 接收 { prompt, options }
  → 校验 prompt 非空
  → 调用 forwardLLMRequest(prompt, options)
  → 返回 LLM 响应 / 500 错误
```

### 4.2 环境配置与连接

| 环境 | 前端 API 地址 | 后端监听端口 |
|------|-------------|------------|
| 本地开发 | `http://localhost:4000`（默认） | 4000 |
| Docker 容器 | `http://backend:4000`（容器内 DNS） | 4000 |

前端通过环境变量 `VITE_API_BASE_URL` 动态配置后端地址：

```typescript
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000'
```

Docker Compose 中自动注入容器间通信地址：

```yaml
frontend:
  environment:
    VITE_API_BASE_URL: http://backend:4000
  depends_on:
    - backend
```

### 4.3 跨域处理

后端启用 CORS 中间件，允许前端跨域请求：

```typescript
app.use(cors({ origin: true, credentials: true }))
```

- `origin: true`：允许所有来源（开发阶段便捷，生产需收紧）
- `credentials: true`：允许携带 Cookie 等凭证

### 4.4 错误处理链路

```
前端 fetch 请求
  → response.ok 判断
    → 不 ok → 读取 response.text() → 抛出 Error
    → ok → response.json() 解析
  → catch 捕获 → setError 显示错误信息
```

后端错误处理：

```
prompt 为空 → 400 { error: "prompt 不能为空" }
LLM 转发异常 → 500 { error: "生成失败，请稍后重试" }（不泄露内部错误细节）
```

---

## 五、安全性设计

### 5.1 密钥保护（核心安全措施）

这是本项目最核心的安全设计——**LLM API Key 永不暴露给前端**。

```
                    ❌ 不安全的做法
┌──────────┐         ┌──────────┐
│  前端     │────────▶│  LLM API  │
│  含 API Key│        │          │
└──────────┘         └──────────┘

                    ✅ 本项目的做法
┌──────────┐         ┌──────────┐         ┌──────────┐
│  前端     │────────▶│  后端代理  │────────▶│  LLM API  │
│  无 API Key│        │  含 API Key│        │          │
└──────────┘         └──────────┘         └──────────┘
```

| 措施 | 说明 |
|------|------|
| API Key 仅存于后端环境变量 | `LLM_API_KEY` 只在 `backend` 容器中配置 |
| 前端仅调用后端代理接口 | `requestCode()` 只请求 `/api/gen-code` |
| 后端注入 Authorization 头 | `headers.Authorization = Bearer ${apiKey}`，密钥不经过浏览器 |
| Docker Compose 环境变量隔离 | `LLM_API_KEY` 仅注入 backend 服务，frontend 无法访问 |

### 5.2 请求防护

| 防护措施 | 实现方式 | 说明 |
|---------|---------|------|
| 请求体大小限制 | `express.json({ limit: '1mb' })` | 防止超大请求体耗尽服务器资源 |
| 参数校验 | `if (!prompt) return 400` | 拒绝无效请求，避免无意义 LLM 调用 |
| 错误信息脱敏 | `res.status(500).json({ error: '生成失败，请稍后重试' })` | 不向客户端暴露内部堆栈或错误细节 |
| Mock 降级 | 未配置 LLM_API_URL 时返回 Mock 数据 | 避免开发阶段密钥泄露或误操作 |

### 5.3 CORS 策略

当前配置为宽松模式（`origin: true`），适用于开发阶段。**生产环境建议收紧**：

```typescript
app.use(cors({
  origin: ['https://your-domain.com'],  // 限制允许的域名
  credentials: true
}))
```

### 5.4 Docker 安全

| 措施 | 说明 |
|------|------|
| Alpine 基础镜像 | `node:20-alpine`，最小化攻击面 |
| 环境变量隔离 | 前后端容器各自独立环境变量，互不可见 |
| 网络隔离 | Docker 内部网络，前端通过服务名访问后端 |
| 构建时注入 | API Key 在容器启动时注入，不写入镜像 |

### 5.5 安全建议（当前未实现但值得考虑）

| 建议 | 优先级 | 说明 |
|------|--------|------|
| 添加 Rate Limiting | 高 | 防止 `/api/gen-code` 接口被恶意刷量 |
| 收紧 CORS origin | 高 | 生产环境限制为前端域名 |
| 添加请求认证 | 中 | 如 JWT Token，防止接口被未授权调用 |
| HTTPS 强制 | 中 | 生产环境全链路加密 |
| 输入净化 | 中 | 对 prompt 做 XSS/注入过滤 |
| 添加 Helmet 中间件 | 低 | 设置安全相关 HTTP 头 |
| 日志审计 | 低 | 记录 API 调用，便于安全审计 |

---

## 六、部署架构

### 6.1 本地开发模式

```
前端 (Vite Dev Server :5173)  ──HTTP──▶  后端 (tsx watch :4000)  ──HTTP──▶  LLM API
     HMR 热更新                          热重载
```

### 6.2 Docker 生产模式

```
前端容器                    后端容器                    外部
┌────────────────────┐    ┌────────────────────┐
│ Nginx/Preview      │    │ Node.js            │
│ :3000              │───▶│ :4000              │───▶ LLM API
│                    │    │                    │
│ VITE_API_BASE_URL  │    │ LLM_API_URL        │
│ = http://backend   │    │ LLM_API_KEY        │
│   :4000            │    │ PORT=4000          │
└────────────────────┘    └────────────────────┘
        ▲                         ▲
        │   docker-compose 编排    │
        └─────────────────────────┘
```

前端容器使用 `vite preview --host 0.0.0.0 --port 3000` 提供静态文件服务，后端容器运行编译后的 `node dist/index.js`。

### 6.3 构建流程

**前端 Dockerfile**：

```
node:20-alpine → pnpm install → pnpm build → vite preview :3000
```

**后端 Dockerfile**：

```
node:20-alpine → pnpm install → pnpm build → node dist/index.js :4000
```

---

## 七、架构总结

| 维度 | 设计决策 | 优势 | 待改进 |
|------|---------|------|--------|
| 前后端分离 | RESTful API + 独立部署 | 独立开发/部署/扩缩容 | 缺少 API 文档（如 OpenAPI） |
| 密钥安全 | 后端代理模式 | API Key 不经过浏览器 | 缺少请求认证 |
| UI 方案 | Ant Design + Tailwind | 企业级组件 + 原子化样式灵活组合 | 两套样式体系需注意冲突 |
| 响应式 | 自定义 mobile/desktop 断点 | 贴合国内设计习惯 | 可考虑更细粒度断点 |
| 容器化 | Docker Compose 一键启动 | 环境一致性好 | 缺少 Nginx 反向代理层 |
| 错误处理 | 前端 Error Boundary + 后端统一错误 | 用户体验友好 | 缺少全局错误监控 |
| 开发体验 | tsx watch + Vite HMR + Mock 降级 | 零配置启动开发 | 可添加 Hot Module 替换提示 |
