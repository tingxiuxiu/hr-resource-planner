/**
 * 前端类型定义 —— 与后端 app/schemas.py 严格对齐（snake_case，字段一一对应）。
 * 依据经验：禁止在调用点私自塞入未声明字段，保持端到端数据契约闭合。
 */

export type WbsLevel = 'epic' | 'capability' | 'feature' | 'story'

export interface Project {
  id: string
  name: string
  source: string
  created_at: string | null
}

export interface ManpowerEntry {
  id: string
  story_id: string
  person_id: string
  month: number // 1..12
  days: number
}

export interface WbsTreeNode {
  id: string
  project_id: string
  parent_id: string | null
  level: WbsLevel
  name: string
  sort: number
  jira_key: string | null
  collapsed: boolean
  children: WbsTreeNode[]
  /** 仅 story 有意义，其它层级恒为空数组。 */
  manpower: ManpowerEntry[]
  /** 仅 story 有意义：人员名册（由人力条目推导，含在册未排期的人）。 */
  people: string[]
}

export interface Person {
  id: string
  name: string
  department_id: string
  department_name: string
  position_id: string
  position_name: string
}

export interface Position {
  id: string
  name: string
  department_id: string
}

export interface Department {
  id: string
  name: string
  positions: Position[]
}

export interface PeopleSearchResult {
  items: Person[]
  total: number
}

export interface ProjectStats {
  story_count: number
  manpower_count: number
  total_days: number
  people_count: number
}

export interface MonthOverItem {
  person_id: string
  name: string
  total: number
  workdays: number
  over: number
}

export interface Aggregates {
  month_workdays: number[] // 12 个月工作日
  month_totals: number[] // 每月已安排人天
  month_headcount: number[] // 每月参与人数
  person_month: Record<string, number> // "personId:month" -> 累计工天
  // JSON 序列化后键为字符串 "1".."12"
  month_over: Record<string, MonthOverItem[]>
}

export interface Meta {
  year: number
  month_workdays: number[]
  wbs_levels: string[]
}

/** 导入 Jira 树的节点（层级唯一写入入口）。 */
export interface ImportNode {
  key?: string | null
  name: string
  level: WbsLevel
  issue_type?: string | null
  children: ImportNode[]
}

export interface ImportPayload {
  source?: string
  nodes: ImportNode[]
}

/** 人力单元格批量写入：days 为 null/空 => 删除该格。 */
export interface ManpowerCell {
  person_id: string
  month: number
  days: number | null
}

export interface ManpowerBatchUpsert {
  cells: ManpowerCell[]
}

/** 前端本地视图状态（不持久化到后端）。 */
export type ViewMode = 'matrix' | 'list'
