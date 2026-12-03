import { Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useDeleteProject } from '@/hooks/useApi'
import type { Project } from '@/types'

interface Props {
  projects: Project[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
}

export function ProjectTabs({ projects, activeId, onSelect, onNew }: Props) {
  const del = useDeleteProject()

  function remove(id: string, name: string, e: React.MouseEvent) {
    e.stopPropagation()
    if (!confirm(`删除项目「${name}」？其层级与人力数据将一并清除。`)) return
    del.mutate(id, {
      onSuccess: () => toast.success(`已删除项目「${name}」`),
      onError: (err) => toast.error((err as Error).message),
    })
  }

  return (
    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pb-2">
      {projects.map((p) => {
        const active = p.id === activeId
        const isEmpty = p.source === 'empty'
        return (
          <div
            key={p.id}
            onClick={() => onSelect(p.id)}
            className={cn(
              'group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors',
              active
                ? 'bg-white text-primary shadow-sm'
                : 'text-white/80 hover:bg-white/15',
            )}
          >
            <span className="max-w-[160px] truncate font-medium">{p.name}</span>
            <span
              className={cn(
                'rounded px-1.5 py-0.5 text-[10px]',
                isEmpty
                  ? 'bg-white/15 text-white/70'
                  : 'bg-white/20 text-white',
              )}
            >
              {isEmpty ? '空' : 'Jira'}
            </span>
            {projects.length > 1 && (
              <button
                type="button"
                onClick={(e) => remove(p.id, p.name, e)}
                className={cn(
                  'rounded p-0.5 opacity-60 transition-opacity hover:opacity-100',
                  active ? 'text-primary hover:bg-primary-50' : 'text-white hover:bg-white/20',
                )}
                title="删除项目"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )
      })}
      <button
        type="button"
        onClick={onNew}
        className="flex shrink-0 items-center gap-1 rounded-lg border border-white/30 px-2.5 py-1.5 text-sm text-white/90 transition-colors hover:bg-white/15"
      >
        <Plus className="h-3.5 w-3.5" /> 新建项目
      </button>
    </div>
  )
}
