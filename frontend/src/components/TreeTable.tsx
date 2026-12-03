import { Inbox } from 'lucide-react'
import { WbsRow } from '@/components/WbsRow'
import { useViewState } from '@/store/ViewState'
import type { WbsTreeNode } from '@/types'

interface Props {
  tree: WbsTreeNode[]
  monthWorkdays: number[]
}

export function TreeTable({ tree, monthWorkdays }: Props) {
  const { filterMonth } = useViewState()

  if (tree.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-16 text-center">
        <Inbox className="mx-auto mb-3 h-10 w-10 text-muted" />
        <p className="text-sm font-medium text-foreground">该项目暂无需求层级</p>
        <p className="mt-1 text-xs text-muted">
          层级由 Jira 数据导入，点击右上角「导入 Jira」载入 Epic → Capability → Feature → Story。
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      {filterMonth !== null && (
        <div className="border-b border-border bg-primary-50 px-4 py-2 text-xs text-primary">
          当前筛选 {filterMonth} 月：仅显示含该月人力的分支。矩阵已折叠为单列。
        </div>
      )}
      <div className="min-w-[760px]">
        {tree.map((node) => (
          <WbsRow
            key={node.id}
            node={node}
            depth={0}
            tree={tree}
            monthWorkdays={monthWorkdays}
          />
        ))}
      </div>
    </div>
  )
}
