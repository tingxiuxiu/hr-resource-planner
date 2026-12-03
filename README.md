# 人力资源规划 · Resource Planner（React + FastAPI）

按「Epic → Capability → Feature → Story」四级需求结构编制月度人力投入（谁、哪个月、多少人天），并实时展示人-月累计超额告警。

## 需求变更：层级只读

> **层级（Epic → Story）由 Jira 数据导入，前端不可创建 / 编辑 / 删除。** 只有「人力投入」可编辑。

约束在数据链路两端同时固化：

- **后端**：不存在任何 `wbs_nodes` 的增删改路由；层级的唯一写入入口是 `POST /api/projects/{id}/import`（Jira 导入）。
- **前端**：树形行只渲染折叠/展开 + 层级徽章 + Jira Key，不渲染任何新增/删除/重命名控件；原「新建 Epic」按钮替换为「导入 Jira」。
- 项目（容器）仍可新建 / 删除；工作流 = 新建空项目 → 导入 Jira 树 → 在 Story 下编制人力。

## 技术栈

| 层 | 技术 |
| --- | --- |
| 前端 | React 19 + TypeScript + Vite + Tailwind CSS v4 + shadcn 风格组件 + TanStack Query + sonner |
| 后端 | FastAPI + SQLAlchemy 2 + Pydantic v2 + Uvicorn |
| 数据库 | PostgreSQL 16 |

## 目录结构

```
/workspace
├── backend/                FastAPI 服务
│   ├── app/
│   │   ├── main.py         入口（CORS、路由、启动 seed）
│   │   ├── config.py       配置（环境变量）
│   │   ├── models.py       ORM 模型（四级 WBS / manpower / 组织主数据）
│   │   ├── schemas.py      Pydantic 契约（与前端 types.ts 一一对应）
│   │   ├── services/       hierarchy（只读约束）/ manpower / aggregates / org
│   │   ├── routers/        projects / jira / manpower / aggregates / org / meta / admin
│   │   └── mock_data.py    4500 人确定性 mock + 示例层级
│   └── requirements.txt
└── frontend/               React SPA
    └── src/
        ├── types.ts        与后端 schemas 严格对齐
        ├── lib/{api,utils,aggregate,levels}.ts
        ├── hooks/          React Query 数据 hooks
        ├── store/ViewState.tsx   前端视图状态（不持久化）
        └── components/     UI 组件
```

## 后端

### 1. 数据库（PostgreSQL）

```bash
# 集群在线（端口 5432）
pg_lsclusters
# 建库建角色（首次）
sudo -u postgres psql -c "CREATE ROLE hr_planner WITH LOGIN PASSWORD 'hrpass';"
sudo -u postgres psql -c "CREATE DATABASE hr_planner OWNER hr_planner;"
```

### 2. 安装依赖

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

### 3. 配置

复制 `.env.example` 为 `.env`（变量均有默认值，本地可直接跑）：

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql+psycopg://hr_planner:hrpass@127.0.0.1:5432/hr_planner` | 数据库连接 |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | 允许的前端源 |
| `YEAR` | `2026` | 工作日计算与聚合的年份 |
| `SEED_DEMO_ON_STARTUP` | `true` | 启动时灌入 mock 示例（含 4500 人组织主数据） |

### 4. 启动

```bash
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

启动时自动建表 + seed（组织主数据、示例项目「智慧零售平台」）。健康检查：`GET http://localhost:8000/api/health`。

### 关键接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/meta` | 年份 / 12 月工作日 / 层级 |
| GET | `/api/projects` | 项目列表 |
| POST | `/api/projects` | 新建空项目 `{name}` |
| DELETE | `/api/projects/{id}` | 删除项目（至少保留一个） |
| GET | `/api/projects/{id}/tree` | 四级嵌套树（story 含 manpower 与 people 名册） |
| GET | `/api/projects/{id}/stats` | 顶部统计卡片 |
| GET | `/api/projects/{id}/aggregates` | 人-月聚合与超额明细（超额判定唯一来源） |
| POST | `/api/projects/{id}/import` | **层级唯一写入入口**：导入 Jira 树 `{source, nodes}` |
| GET | `/api/people/all` | 全量人员（前端构建搜索索引） |
| GET | `/api/people?q=&dept_id=&limit=` | 人员搜索 |
| GET | `/api/departments` | 部门（含岗位） |
| PUT | `/api/stories/{id}/manpower` | 批量写入人力单元格 `{cells:[{person_id,month,days|null}]}`，空值删除 |
| POST | `/api/admin/reseed-demo` | 重置示例业务数据（保留组织主数据） |

## 前端

### 1. 安装与启动

```bash
cd frontend
pnpm install
pnpm dev          # http://localhost:5173 ，/api 代理到 http://localhost:8000
```

生产构建：

```bash
pnpm build        # 输出 dist/
pnpm preview
```

如后端不在 `localhost:8000`，设置 `VITE_API_BASE=http://<host>:<port>/api` 后重新构建（注意后端需把该源加入 `CORS_ORIGINS`）。

### 2. 功能

- 顶部统计卡片 / 12 月排期概览（点击磁贴按月份筛选，超额红色告警）。
- 四级树只读（折叠/展开）；Story 展开后编制人力。
- **矩阵视图**（默认）：人员 × 12 月网格，单元格直接输入人天，空值删除；跨 Story 人-月累计超额即时标红；吸顶表头 / 吸左人员列。
- **列表视图**：每人每月一行，人员用可搜索选择器（搜索框 + 部门芯片 + 键盘 ↑↓/Enter/Esc）。
- 人员选择器一次拉取 4500 人并本地建索引，搜索为多 token AND 匹配。
- 导入 Jira：弹窗内粘贴 JSON 或用内置示例 Mock，校验四级层级顺序。

## 联调验证（已通过）

- 页面渲染完整，零控制台错误。
- 层级只读：树行无新增/删除/重命名控件，无「新建 Epic」。
- 默认矩阵视图：示例 Story「手机号验证码登录」中邹懿 1 月 25 天（上限 22 工作日）单元格红色。
- 人员选择器搜索过滤 + 选择回填正常。
- 矩阵编辑：输入超工作日值即时标红且合计实时更新；清空清除红色。
- 列表 ↔ 矩阵切换互通；月份筛选折叠为单列。

## 部署说明

- 前端 `dist/` 是纯静态产物，可用静态站点托管；但它通过 `/api` 调用后端，生产环境需将后端部署在可访问的主机上，并配置 `VITE_API_BASE` 指向它（或在同一域名下反代 `/api`）。
- 后端 FastAPI + PostgreSQL 需要独立的服务端运行环境，不能随纯静态站点一起发布。
