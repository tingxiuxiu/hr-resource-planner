import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { Header } from '@/components/Header'
import { ProjectTabs } from '@/components/ProjectTabs'
import { StatsCards } from '@/components/StatsCards'
import { MonthOverview } from '@/components/MonthOverview'
import { Toolbar } from '@/components/Toolbar'
import { TreeTable } from '@/components/TreeTable'
import { NewProjectDialog } from '@/components/NewProjectDialog'
import { ImportDialog } from '@/components/ImportDialog'
import {
  useAggregates,
  useMeta,
  useProjects,
  useStats,
  useTree,
} from '@/hooks/useApi'
import { usePeopleData } from '@/hooks/usePeopleData'
import type { Project } from '@/types'

const ACTIVE_KEY = 'rp_active_project'

export default function App() {
  const [activeId, setActiveId] = useState<string | null>(() =>
    localStorage.getItem(ACTIVE_KEY),
  )
  const [newOpen, setNewOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)

  const projectsQ = useProjects()
  const projects = projectsQ.data ?? []
  const metaQ = useMeta()
  const treeQ = useTree(activeId)
  const statsQ = useStats(activeId)
  const aggQ = useAggregates(activeId)
  usePeopleData() // 预拉取全量人员，供矩阵/列表/选择器使用

  // 激活项目兜底
  useEffect(() => {
    if (projects.length === 0) return
    if (!activeId || !projects.some((p) => p.id === activeId)) {
      setActiveId(projects[0].id)
    }
  }, [projects, activeId])

  useEffect(() => {
    if (activeId) localStorage.setItem(ACTIVE_KEY, activeId)
  }, [activeId])

  const activeProject: Project | null =
    projects.find((p) => p.id === activeId) ?? null

  const monthWorkdays =
    metaQ.data?.month_workdays ?? aggQ.data?.month_workdays ?? Array(12).fill(22)

  function handleCreated(p: Project) {
    setActiveId(p.id)
    setImportOpen(true)
  }

  const loading = projectsQ.isLoading

  return (
    <div className="min-h-screen bg-bg">
      <Header
        activeProject={activeProject}
        onImport={() => setImportOpen(true)}
      >
        <ProjectTabs
          projects={projects}
          activeId={activeId}
          onSelect={setActiveId}
          onNew={() => setNewOpen(true)}
        />
      </Header>

      <main className="mx-auto max-w-[1400px] space-y-3 px-4 py-4">
        {loading ? (
          <div className="py-20 text-center text-sm text-muted">加载中…</div>
        ) : (
          <>
            {statsQ.data ? <StatsCards stats={statsQ.data} /> : null}
            <Toolbar />
            {aggQ.data ? <MonthOverview aggregates={aggQ.data} /> : null}
            {treeQ.data ? (
              <TreeTable tree={treeQ.data} monthWorkdays={monthWorkdays} />
            ) : (
              <div className="py-20 text-center text-sm text-muted">加载层级数据…</div>
            )}
            <footer className="pt-2 text-center text-xs text-muted">
              层级由 Jira 导入，只读；人力投入可编辑。后端聚合为人-月超额判定的唯一来源。
            </footer>
          </>
        )}
      </main>

      <NewProjectDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreated={handleCreated}
      />
      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        projectId={activeId}
        projectName={activeProject?.name}
      />
      <Toaster position="top-right" richColors closeButton />
    </div>
  )
}
