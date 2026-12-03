import { LayoutGrid, List } from 'lucide-react'
import { cn } from '@/lib/utils'
import { LEVEL_ORDER, levelMeta } from '@/lib/levels'
import { useViewState } from '@/store/ViewState'

export function Toolbar() {
  const { viewMode, setViewMode } = useViewState()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-2.5 shadow-sm">
      {/* 图例 */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs text-muted">图例：</span>
        {LEVEL_ORDER.map((lvl) => {
          const meta = levelMeta(lvl)
          return (
            <span key={lvl} className="flex items-center gap-1.5 text-xs text-muted-fg">
              <span className={cn('h-2.5 w-2.5 rounded-full', meta.bg)} />
              {meta.label}
            </span>
          )
        })}
      </div>

      {/* 视图切换 */}
      <div className="flex items-center gap-2">
        <span className="hidden text-xs text-muted sm:inline">
          提示：矩阵单元格直接输入人天，空值即删除
        </span>
        <div className="flex overflow-hidden rounded-lg border border-border">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'flex items-center gap-1 px-2.5 py-1 text-xs font-medium transition-colors',
              viewMode === 'list'
                ? 'bg-primary text-primary-fg'
                : 'bg-surface text-muted-fg hover:bg-surface-3',
            )}
          >
            <List className="h-3.5 w-3.5" /> 列表
          </button>
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={cn(
              'flex items-center gap-1 px-2.5 py-1 text-xs font-medium transition-colors',
              viewMode === 'matrix'
                ? 'bg-primary text-primary-fg'
                : 'bg-surface text-muted-fg hover:bg-surface-3',
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> 矩阵
          </button>
        </div>
      </div>
    </div>
  )
}
