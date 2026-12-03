import type { ReactNode } from 'react'
import { Download, RefreshCw, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useReseedDemo } from '@/hooks/useApi'
import type { Project } from '@/types'

interface Props {
  activeProject: Project | null
  onImport: () => void
  children?: ReactNode
}

export function Header({ activeProject, onImport, children }: Props) {
  const reseed = useReseedDemo()

  function onReseed() {
    if (!confirm('重置示例数据？将清空所有业务数据并重新灌入 Mock 示例（保留组织主数据）。')) return
    reseed.mutate(undefined, {
      onSuccess: () => toast.success('已重置为示例数据'),
      onError: (err) => toast.error((err as Error).message),
    })
  }

  function onExport() {
    toast.info('导出功能：可由后端 /export 提供，当前为前端规划项')
  }

  return (
    <header className="bg-gradient-to-r from-primary via-indigo-500 to-violet-600 text-white shadow-md">
      <div className="mx-auto max-w-[1400px] px-4 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-lg font-bold backdrop-blur">
              RP
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">人力资源规划</h1>
              <p className="text-xs text-white/80">
                Resource Planner · 按 Epic → Capability → Feature → Story 编制月度人力
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onExport}
              className="text-white/90 hover:bg-white/15 hover:text-white"
            >
              <Download className="h-4 w-4" /> 导出
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onReseed}
              disabled={reseed.isPending}
              className="text-white/90 hover:bg-white/15 hover:text-white"
            >
              <RefreshCw
                className={reseed.isPending ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
              />{' '}
              重置示例
            </Button>
            <Button
              size="sm"
              onClick={onImport}
              disabled={!activeProject}
              className="bg-white text-primary hover:bg-white/90"
            >
              <Upload className="h-4 w-4" /> 导入 Jira
            </Button>
          </div>
        </div>
        {children}
      </div>
    </header>
  )
}
