import axios from 'axios'
import type {
  Aggregates,
  Department,
  ImportPayload,
  ManpowerBatchUpsert,
  ManpowerCell,
  ManpowerEntry,
  Meta,
  PeopleSearchResult,
  Person,
  Project,
  ProjectStats,
  WbsLevel,
  WbsTreeNode,
} from '@/types'

/** API 基址：默认走 Vite 代理 `/api` → 后端 8000，可用 VITE_API_BASE 覆盖。 */
const baseURL = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api'

const http = axios.create({ baseURL, timeout: 20000 })

// 统一错误处理：把 axios 错误转成可读 message
http.interceptors.response.use(
  (r) => r,
  (error) => {
    const detail =
      error?.response?.data?.detail ?? error?.response?.data?.message ?? error?.message ?? '请求失败'
    const msg = typeof detail === 'string' ? detail : JSON.stringify(detail)
    return Promise.reject(new Error(msg))
  },
)

export const api = {
  // ---- 健康 / 元信息 ----
  getHealth: () => http.get('/health').then((r) => r.data),
  getMeta: () => http.get<Meta>('/meta').then((r) => r.data),

  // ---- 项目 ----
  getProjects: () => http.get<Project[]>('/projects').then((r) => r.data),
  createProject: (name: string) =>
    http.post<Project>('/projects', { name }).then((r) => r.data),
  deleteProject: (id: string) => http.delete(`/projects/${id}`).then((r) => r.data),
  getTree: (projectId: string) =>
    http.get<WbsTreeNode[]>(`/projects/${projectId}/tree`).then((r) => r.data),
  getStats: (projectId: string) =>
    http.get<ProjectStats>(`/projects/${projectId}/stats`).then((r) => r.data),
  getAggregates: (projectId: string, year?: number) =>
    http
      .get<Aggregates>(`/projects/${projectId}/aggregates`, {
        params: year ? { year } : undefined,
      })
      .then((r) => r.data),

  // ---- 组织主数据 ----
  getDepartments: () => http.get<Department[]>('/departments').then((r) => r.data),
  getAllPeople: () => http.get<Person[]>('/people/all').then((r) => r.data),
  searchPeople: (params: { q?: string; deptId?: string | null; limit?: number }) =>
    http
      .get<PeopleSearchResult>('/people', {
        params: {
          q: params.q || undefined,
          dept_id: params.deptId || undefined,
          limit: params.limit ?? 150,
        },
      })
      .then((r) => r.data),

  // ---- 人力（可编辑） ----
  getManpower: (storyId: string) =>
    http.get<ManpowerEntry[]>(`/stories/${storyId}/manpower`).then((r) => r.data),
  getRoster: (storyId: string) =>
    http.get<string[]>(`/stories/${storyId}/roster`).then((r) => r.data),
  upsertManpower: (storyId: string, cells: ManpowerCell[]) =>
    http
      .put<ManpowerEntry[]>(`/stories/${storyId}/manpower`, {
        cells,
      } satisfies ManpowerBatchUpsert)
      .then((r) => r.data),

  // ---- Jira 导入（层级唯一写入入口） ----
  importTree: (projectId: string, payload: ImportPayload) =>
    http
      .post<WbsTreeNode[]>(`/projects/${projectId}/import`, payload)
      .then((r) => r.data),

  // ---- 管理 ----
  reseedDemo: () => http.post('/admin/reseed-demo').then((r) => r.data),
}

export type { WbsLevel, Person, Department }
