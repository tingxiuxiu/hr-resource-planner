import { ChevronRight, Link2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { ManpowerList } from '@/components/ManpowerList'
import { ManpowerMatrix } from '@/components/ManpowerMatrix'
import { cn } from '@/lib/utils'
import { levelMeta } from '@/lib/levels'
import { useViewState } from '@/store/ViewState'
import type { WbsTreeNode } from '@/types'

interface Props {
  node: WbsTreeNode
  depth: number
  tree: WbsTreeNode[]
  monthWorkdays: number[]
}

/** 当前节点在月份筛选下是否可见（自身或任一后代含该月人力）。 */
function nodeVisible(node: WbsTreeNode, filterMonth: number | null): boolean {
  if (!filterMonth) return true
  if (node.level === 'story') {
    return node.manpower.some((m) => m.month === filterMonth)
  }
  return node.children.some((c) => nodeVisible(c, filterMonth))
}

export function WbsRow({ node, depth, tree, monthWorkdays }: Props) {
  const { collapsed, toggleCollapsed, viewMode, filterMonth } = useViewState()

  if (!nodeVisible(node, filterMonth)) return null

  const meta = levelMeta(node.level)
  const isStory = node.level === 'story'
  const isExpanded = !collapsed.has(node.id)
  // 非 Story 看子节点；Story 恒可展开（编制人力）
  const canExpand = node.children.length > 0 || isStory

  // Story 人天合计（全部月份）
  const storyTotal = isStory
    ? node.manpower.reduce((s, m) => s + Number(m.days || 0), 0)
    : 0

  return (
    <>
      <div
        className={cn(
          'flex items-center gap-2 border-b border-border/60 px-2 py-1.5 hover:bg-surface-2',
          isStory && 'bg-surface-2/40',
        )}
      >
        <span style={{ width: depth * 18 }} />
        {canExpand ? (
          <button
            type="button"
            onClick={() => toggleCollapsed(node.id)}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted hover:bg-surface-3"
            title={isExpanded ? '收起' : '展开'}
          >
            <ChevronRight
              className={cn(
                'h-4 w-4 transition-transform',
                isExpanded && 'rotate-90',
              )}
            />
          </button>
        ) : (
          <span className="h-5 w-5 shrink-0" />
        )}
        <Badge variant={meta.badge} className="shrink-0">
          {meta.label}
        </Badge>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
          {node.name}
        </span>
        {node.jira_key && (
          <span
            className="hidden shrink-0 items-center gap-1 text-[10px] text-muted sm:inline-flex"
            title={`Jira Key: ${node.jira_key}`}
          >
            <Link2 className="h-3 w-3" />
            {node.jira_key}
          </span>
        )}
        {isStory && (
          <span className="shrink-0 rounded-md bg-surface-3 px-2 py-0.5 text-xs text-muted-fg">
            合计 {storyTotal} 人天
          </span>
        )}
      </div>

      {/* 展开内容 */}
      {isExpanded && (
        <div className="bg-surface/40">
          {isStory ? (
            <div className="px-2 pb-2 pt-1" style={{ marginLeft: depth * 18 + 28 }}>
              {viewMode === 'matrix' ? (
                <ManpowerMatrix
                  story={node}
                  tree={tree}
                  monthWorkdays={monthWorkdays}
                  filterMonth={filterMonth}
                />
              ) : (
                <ManpowerList
                  story={node}
                  tree={tree}
                  monthWorkdays={monthWorkdays}
                  filterMonth={filterMonth}
                />
              )}
            </div>
          ) : (
            node.children.map((child) => (
              <WbsRow
                key={child.id}
                node={child}
                depth={depth + 1}
                tree={tree}
                monthWorkdays={monthWorkdays}
              />
            ))
          )}
        </div>
      )}
    </>
  )
}
