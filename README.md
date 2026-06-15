# ROAMIE

一个面向移动端的旅行记忆应用。用户可以创建行程、记录旅行瞬间、查看路线和时间线，并生成城市印章、旅行回顾与分享海报。

前端使用 React、Vite 和 Tailwind CSS 构建；Supabase 提供认证、Postgres 数据库和私有图片存储。

## 项目状态

> Supabase 前端集成和数据库 migration 已完成。运行真实业务前，需要配置项目凭据，并将 `supabase/migrations` 应用到你的 Supabase 项目。

| 能力                             | 当前状态                       |
| -------------------------------- | ------------------------------ |
| 页面与视觉交互                   | 已实现                         |
| 登录、注册、会话恢复与密码重置   | 已实现                         |
| Supabase Auth                    | 已接入                         |
| 行程、瞬间和个人资料持久化       | 已实现                         |
| 图片上传与读取                   | 已接入私有 Supabase Storage    |
| Row Level Security               | migration 已提供，需应用到后端 |
| 自动化测试、格式检查、Lint 与 CI | 已配置                         |

## 已有功能

- 启动页与三步新手引导
- 登录、注册、密码显隐和基础表单校验
- 首页旅行概览与快捷入口
- 行程列表、状态筛选和空状态
- 四步创建行程流程
- 行程详情、旅行数据统计和快速记录
- 路线地图、路线回放和地点切换
- 按天展示的旅行时间线
- 旅行瞬间详情与心情标签
- 城市印章墙
- 年度回顾、旅行统计和海报模板
- 个人中心设置：账户安全、通知偏好、JSON 旅行备份、动画与字号偏好
- 移动端优先布局，桌面端以手机容器展示

## 技术栈

- [React 19](https://react.dev/)
- [Vite 8](https://vite.dev/)
- [Tailwind CSS 3](https://tailwindcss.com/)
- [Lucide React](https://lucide.dev/)
- [Supabase](https://supabase.com/)：Auth、Postgres 和 Storage
- PostCSS 与 Autoprefixer

## 运行环境

- Node.js `^20.19.0` 或 `>=22.12.0`
- npm

该 Node.js 要求来自当前安装的 Vite 8。

## 本地运行

```bash
npm install
npm run dev
```

开发服务器默认监听：

```text
http://127.0.0.1:5173/
```

生产构建：

```bash
npm run build
```

本地预览生产构建：

```bash
npm run preview
```

构建产物位于 `dist/`，不要直接修改其中的文件。

## npm 命令

| 命令                   | 作用                 |
| ---------------------- | -------------------- |
| `npm run dev`          | 启动 Vite 开发服务器 |
| `npm run build`        | 生成生产构建         |
| `npm run preview`      | 本地预览 `dist/`     |
| `npm run lint`         | 运行 ESLint          |
| `npm run format`       | 使用 Prettier 格式化 |
| `npm run format:check` | 检查格式             |
| `npm run test`         | 运行 Vitest          |
| `npm run test:watch`   | 监听模式运行测试     |

## 项目结构

```text
roamie/
├─ src/
│  ├─ components/          # 通用 UI 与错误边界
│  ├─ data/                # 新手引导与界面选项
│  ├─ features/            # 主应用与认证
│  ├─ hooks/               # Supabase 异步状态 hooks
│  ├─ lib/                 # 环境配置、Supabase Client 与工具
│  ├─ services/            # 数据库、统计与 Storage 操作
│  ├─ test/                # 测试初始化
│  ├─ App.jsx              # Provider 与错误边界入口
│  ├─ index.css            # Tailwind 入口、全局样式和路线动画
│  └─ main.jsx             # React 应用入口
├─ supabase/
│  └─ migrations/          # 表、索引、触发器、RLS 与 Storage policies
├─ public/                 # 静态部署文件
├─ .github/workflows/      # CI
├─ index.html              # HTML 模板、字体和页面元信息
├─ tailwind.config.js      # 品牌颜色、字体、圆角、阴影和动画
├─ postcss.config.js       # Tailwind 与 Autoprefixer
├─ vite.config.js          # Vite React 插件
├─ package.json            # 依赖和运行命令
└─ dist/                   # 生产构建产物
```

### 当前前端架构

项目暂未使用 React Router。`App` 组件通过 `view` 状态切换页面：

```mermaid
flowchart TD
    Splash["启动页"] --> Login["登录"]
    Splash --> Register["注册"]
    Login --> Home["首页"]
    Register --> Onboarding["新手引导"]
    Onboarding --> Home
    Home --> Trips["行程列表"]
    Trips --> Create["创建行程"]
    Trips --> Detail["行程详情"]
    Detail --> Map["路线地图"]
    Detail --> Timeline["时间线"]
    Detail --> Moment["瞬间详情"]
    Detail --> Stamps["城市印章"]
    Home --> Recap["旅行回顾"]
    Recap --> Poster["海报生成"]
    Home --> Profile["个人中心"]
```

`src/data/mockData.js` 只保留新手引导、心情、标签和视觉模板等非持久化选项。行程、瞬间、图片、资料和统计均来自 Supabase。通知与界面偏好按用户保存在浏览器 `localStorage`，旅行备份可从个人中心导出为 JSON。

## Supabase 接入

### 1. 安装客户端

项目已经包含 Supabase SDK。重新安装依赖时执行：

```bash
npm install @supabase/supabase-js
```

### 2. 配置环境变量

在项目根目录创建 `.env.local`：

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

可以从 Supabase Dashboard 的项目设置或 Connect 对话框获取 URL 和客户端 key。

注意：

- Vite 只会把以 `VITE_` 开头的变量暴露给前端代码。
- 前端只能使用 Supabase publishable key，旧项目也可能仍使用 anon key。
- 不要把 `service_role` key、数据库密码或其他管理凭据放入 `.env.local` 的 `VITE_*` 变量。
- 环境变量修改后需要重启开发服务器。
- `.env.local` 不应提交到版本控制。

### 3. 初始化 Supabase Client

项目中的 `src/lib/supabase.js` 会检测环境变量，并启用持久化 session、自动 token 刷新和 URL session 检测。核心初始化方式如下：

```js
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);
```

### 4. 应用数据库 migration

如果后端尚未建立这些表，可以使用：

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

也可以在 Supabase SQL Editor 中审查并执行：

```text
supabase/migrations/202606140001_initial_schema.sql
```

如果现有后端已有同名表或策略，应先对比 schema，再调整 migration，避免覆盖已有设计。

### 5. Supabase Auth

认证层已经接入以下 Supabase API：

```js
// 登录
const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password,
});

// 注册
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    data: {
      display_name: name,
    },
  },
});

// 退出
await supabase.auth.signOut();
```

应用启动时已经：

1. 使用 `supabase.auth.getSession()` 恢复当前会话。
2. 使用 `supabase.auth.onAuthStateChange()` 监听登录、登出和 token 刷新。
3. 在会话加载完成前显示 loading 状态。
4. 未登录时只显示启动、登录和注册页面。
5. 根据 Supabase 项目的邮件确认设置处理注册结果。

“忘记密码”按钮已经接入：

```js
await supabase.auth.resetPasswordForEmail(email, {
  redirectTo: `${window.location.origin}/`,
});
```

同时需要在 Supabase Auth 的 URL Configuration 中配置生产环境 Site URL 和允许的 Redirect URLs。

## 数据模型

下面是 migration 使用的核心模型。你的 Supabase 项目如果已经有表，请按实际表名和字段调整前端 service 层，不要重复创建。

### `profiles`

| 字段           | 类型          | 说明                       |
| -------------- | ------------- | -------------------------- |
| `id`           | `uuid`        | 主键，关联 `auth.users.id` |
| `display_name` | `text`        | 显示名称                   |
| `avatar_path`  | `text`        | 私有 Storage 头像路径      |
| `bio`          | `text`        | 个人简介                   |
| `created_at`   | `timestamptz` | 创建时间                   |
| `updated_at`   | `timestamptz` | 更新时间                   |

### `trips`

| 字段          | 类型          | 说明                             |
| ------------- | ------------- | -------------------------------- |
| `id`          | `uuid`        | 行程 ID                          |
| `user_id`     | `uuid`        | 所属用户                         |
| `name`        | `text`        | 行程名称                         |
| `city`        | `text`        | 城市                             |
| `country`     | `text`        | 国家或地区                       |
| `start_date`  | `date`        | 开始日期                         |
| `end_date`    | `date`        | 结束日期                         |
| `status`      | `text`        | `draft`、`ongoing` 或 `finished` |
| `mood`        | `text`        | 行程心情                         |
| `tags`        | `text[]`      | 行程标签                         |
| `cover_style` | `text`        | 封面样式                         |
| `cover_path`  | `text`        | Storage 文件路径                 |
| `distance_km` | `numeric`     | 路程                             |
| `created_at`  | `timestamptz` | 创建时间                         |
| `updated_at`  | `timestamptz` | 更新时间                         |

### `moments`

| 字段          | 类型               | 说明     |
| ------------- | ------------------ | -------- |
| `id`          | `uuid`             | 瞬间 ID  |
| `user_id`     | `uuid`             | 所属用户 |
| `trip_id`     | `uuid`             | 所属行程 |
| `place_name`  | `text`             | 地点名称 |
| `note`        | `text`             | 旅行笔记 |
| `mood`        | `text`             | 心情     |
| `weather`     | `text`             | 天气     |
| `happened_at` | `timestamptz`      | 记录时间 |
| `latitude`    | `double precision` | 纬度     |
| `longitude`   | `double precision` | 经度     |
| `tags`        | `text[]`           | 瞬间标签 |
| `created_at`  | `timestamptz`      | 创建时间 |
| `updated_at`  | `timestamptz`      | 更新时间 |

### `moment_photos`

| 字段           | 类型          | 说明             |
| -------------- | ------------- | ---------------- |
| `id`           | `uuid`        | 图片记录 ID      |
| `user_id`      | `uuid`        | 所属用户         |
| `moment_id`    | `uuid`        | 所属瞬间         |
| `storage_path` | `text`        | Storage 对象路径 |
| `sort_order`   | `integer`     | 图片顺序         |
| `created_at`   | `timestamptz` | 创建时间         |

路线可以直接根据 `moments.happened_at`、`latitude` 和 `longitude` 排序生成；只有需要手动调整路线时，再新增独立的 `route_stops` 表。

## Row Level Security

所有用户数据表都应开启 RLS，并限制用户只能访问自己的记录。以下是 `trips` 表的策略模板：

```sql
alter table public.trips enable row level security;

create policy "Users can read their own trips"
on public.trips
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own trips"
on public.trips
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own trips"
on public.trips
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own trips"
on public.trips
for delete
to authenticated
using ((select auth.uid()) = user_id);
```

migration 已为 `profiles`、`trips`、`moments`、`moment_photos` 和 Storage objects 提供对应策略。不要只依赖前端传入的 `user_id` 做权限判断。

建议为常用关联字段建立索引：

```sql
create index if not exists trips_user_id_idx
on public.trips (user_id);

create index if not exists moments_user_id_idx
on public.moments (user_id);

create index if not exists moments_trip_id_happened_at_idx
on public.moments (trip_id, happened_at);
```

## Supabase Storage

migration 会创建两个私有 bucket：

```text
moment-photos
avatars
```

推荐对象路径：

```text
{user_id}/{trip_id}/{moment_id}/{filename}
{user_id}/avatar.{extension}
```

Storage 也使用 RLS。上传、读取和删除策略应验证对象路径第一段等于当前用户 ID。私有 bucket 的图片通过 signed URL 或认证下载接口展示，不要永久保存短时 signed URL。

对于已存在的 Supabase 项目，`202606150002_ensure_profile_avatars.sql` 会补齐
`profiles.avatar_path`、`profiles_insert_own` 策略、`avatars` bucket 与对应 Storage policies。

## 前端接入映射

| 当前界面           | Supabase 能力                          |
| ------------------ | -------------------------------------- |
| `LoginScreen`      | `auth.signInWithPassword`              |
| `RegisterScreen`   | `auth.signUp`                          |
| “Forgot password?” | `auth.resetPasswordForEmail`           |
| `ProfileScreen`    | 更新资料、密码重置、通知偏好与旅行备份 |
| `TripsScreen`      | 查询当前用户的 `trips`                 |
| `CreateTripScreen` | 新增 `trips`                           |
| `TripDetailScreen` | 查询单个行程及其 `moments`             |
| `QuickRecordSheet` | 新增 `moments`，上传图片到 Storage     |
| `MapRouteScreen`   | 按时间读取带坐标的 `moments`           |
| `TimelineScreen`   | 按 `happened_at` 分组排序              |
| `CityStampsScreen` | 根据已完成行程聚合城市                 |
| `RecapScreen`      | 聚合行程、瞬间和图片统计               |

## 代码结构

当前代码已拆分为 UI、features、hooks、services 和 Supabase 基础层：

```text
src/
├─ components/
│  ├─ ErrorBoundary.jsx
│  └─ ui/
├─ features/
│  ├─ app/
│  └─ auth/
├─ hooks/
│  ├─ useProfile.js
│  ├─ useTrips.js
│  ├─ useMoments.js
│  └─ useTravelAnalytics.js
├─ lib/
│  ├─ env.js
│  └─ supabase.js
├─ services/
│  ├─ trips.js
│  ├─ moments.js
│  ├─ profiles.js
│  ├─ storage.js
│  └─ analytics.js
├─ App.jsx
├─ index.css
└─ main.jsx
```

service 层集中处理 Supabase 查询和字段映射，hooks 管理异步状态，页面组件负责交互与展示。

## 已知限制

- 工作区不包含真实 Supabase URL/key，需要自行创建 `.env.local`。
- migration 尚未自动执行到你的线上 Supabase 项目。
- “Remember me” 当前沿用 Supabase 默认持久化策略，没有提供临时会话模式。
- 海报使用浏览器端 DOM 转图片，外部字体或浏览器限制可能影响导出。
- Web Share API 并非所有桌面浏览器都支持，不支持时可使用保存图片。
- 页面导航只存在于 React 状态中，浏览器 URL 不会变化。
- 主应用页面仍集中在 `RoamieApp.jsx`，后续可继续按 trips、moments、recap 拆分。
- 尚未加入离线缓存、端到端测试和生产监控。

## 部署

执行：

```bash
npm run build
```

然后将 `dist/` 部署到支持静态站点的平台，例如 Vercel、Netlify 或 Cloudflare Pages。

部署时需要：

- 在部署平台配置 `VITE_SUPABASE_URL`。
- 配置 `VITE_SUPABASE_PUBLISHABLE_KEY`。
- 在 Supabase Auth 中加入生产域名和回调地址。
- 确认生产环境使用的数据库表、RLS 和 Storage policies 已发布。
- 不要将管理密钥放进前端构建。

仓库已经提供 `vercel.json` 和 `public/_redirects`，用于静态托管平台的 SPA fallback。

## 官方文档

- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/installing)
- [Supabase Client 初始化](https://supabase.com/docs/reference/javascript/initializing)
- [Supabase Password Auth](https://supabase.com/docs/guides/auth/passwords)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Storage Access Control](https://supabase.com/docs/guides/storage/security/access-control)
- [Vite 环境变量](https://vite.dev/guide/env-and-mode)
