import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { ManpowerCell } from '@/types'

/* ---------------- 查询 ---------------- */

export function useMeta() {
  return useQuery({ queryKey: ['meta'], queryFn: api.getMeta })
}

export function useProjects() {
  return useQuery({ queryKey: ['projects'], queryFn: api.getProjects })
}

export function useTree(projectId: string | undefined | null) {
  return useQuery({
    queryKey: ['tree', projectId],
    queryFn: () => api.getTree(projectId!),
    enabled: !!projectId,
  })
}

export function useStats(projectId: string | undefined | null) {
  return useQuery({
    queryKey: ['stats', projectId],
    queryFn: () => api.getStats(projectId!),
    enabled: !!projectId,
  })
}

export function useAggregates(projectId: string | undefined | null, year?: number) {
  return useQuery({
    queryKey: ['aggregates', projectId, year ?? 'default'],
    queryFn: () => api.getAggregates(projectId!, year),
    enabled: !!projectId,
  })
}

export function useDepartments() {
  return useQuery({
    queryKey: ['departments'],
    queryFn: api.getDepartments,
    staleTime: 1000 * 60 * 5,
  })
}

export function usePeople(params: {
  q: string
  deptId: string | null
  enabled?: boolean
}) {
  return useQuery({
    queryKey: ['people', params.q, params.deptId],
    queryFn: () =>
      api.searchPeople({ q: params.q, deptId: params.deptId, limit: 150 }),
    enabled: params.enabled ?? true,
    staleTime: 1000 * 30,
  })
}

/* ---------------- 变更 ---------------- */

function projectKeys(projectId: string) {
  return [
    ['tree', projectId],
    ['stats', projectId],
    ['aggregates', projectId],
  ] as const
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => api.createProject(name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.deleteProject(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

/** 批量写入某 Story 人力矩阵单元格（空值删除）。 */
export function useUpsertManpower(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: { storyId: string; cells: ManpowerCell[] }) =>
      api.upsertManpower(vars.storyId, vars.cells),
    onSuccess: () => {
      for (const k of projectKeys(projectId)) qc.invalidateQueries({ queryKey: k })
    },
  })
}

/** Jira 导入：层级唯一写入入口。 */
export function useImportTree(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.importTree.bind(null, projectId),
    onSuccess: () => {
      for (const k of projectKeys(projectId)) qc.invalidateQueries({ queryKey: k })
      qc.invalidateQueries({ queryKey: ['projects'] })
    },
  })
}

export function useReseedDemo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.reseedDemo,
    onSuccess: () => qc.invalidateQueries(),
  })
}
