import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { ViewMode } from '@/types'

interface ViewStateValue {
  viewMode: ViewMode
  setViewMode: (m: ViewMode) => void
  filterMonth: number | null
  setFilterMonth: (m: number | null) => void
  /** 折叠的节点 id 集合（前端本地状态，不写后端）。 */
  collapsed: Set<string>
  toggleCollapsed: (id: string) => void
  expandAll: () => void
}

const ViewStateContext = createContext<ViewStateValue | null>(null)

export function ViewStateProvider({ children }: { children: ReactNode }) {
  const [viewMode, setViewMode] = useState<ViewMode>('matrix')
  const [filterMonth, setFilterMonth] = useState<number | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const toggleCollapsed = useCallback((id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const expandAll = useCallback(() => setCollapsed(new Set()), [])

  const value = useMemo<ViewStateValue>(
    () => ({
      viewMode,
      setViewMode,
      filterMonth,
      setFilterMonth,
      collapsed,
      toggleCollapsed,
      expandAll,
    }),
    [viewMode, filterMonth, collapsed, toggleCollapsed, expandAll],
  )

  return (
    <ViewStateContext.Provider value={value}>{children}</ViewStateContext.Provider>
  )
}

export function useViewState(): ViewStateValue {
  const ctx = useContext(ViewStateContext)
  if (!ctx) throw new Error('useViewState 必须在 ViewStateProvider 内使用')
  return ctx
}
