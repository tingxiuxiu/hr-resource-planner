import { cn } from '@/lib/utils'
import { useViewState } from '@/store/ViewState'
import type { Aggregates } from '@/types'

export function MonthOverview({ aggregates }: { aggregates: Aggregates }) {
  const { filterMonth, setFilterMonth } = useViewState()
  const months = Array.from({ length: 12 }, (_, i) => i) // 0-indexed

  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          📅 年度月度排期概览（{aggregates.month_workdays[0] ? '' : ''}点击月份筛选）
        </h3>
        {filterMonth !== null && (
          <button
            type="button"
            onClick={() => setFilterMonth(null)}
            className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/15"
          >
            清除 {filterMonth} 月筛选 ✕
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
        {months.map((m) => {
          const month = m + 1
          const workdays = aggregates.month_workdays[m] ?? 0
          const total = aggregates.month_totals[m] ?? 0
          const headcount = aggregates.month_headcount[m] ?? 0
          const over = aggregates.month_over[String(month)] ?? []
          const overCount = over.length
          const cap = workdays * headcount
          const rate = cap > 0 ? Math.min(total / cap, 1.5) : 0
          const selected = filterMonth === month
          const isOver = overCount > 0

          const tileClass = isOver
            ? 'border-danger bg-danger-50'
            : selected
              ? 'border-primary bg-primary-50'
              : 'border-border bg-surface-2 hover:bg-surface-3'

          const barColor = isOver
            ? 'bg-danger'
            : rate >= 1
              ? 'bg-danger'
              : rate >= 0.75
                ? 'bg-story'
                : 'bg-feature'

          return (
            <button
              key={month}
              type="button"
              onClick={() => setFilterMonth(selected ? null : month)}
              className={cn(
                'rounded-lg border p-2 text-left transition-colors',
                tileClass,
              )}
            >
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-foreground">
                  {month}月
                </span>
                <span className="text-[10px] text-muted">{workdays}工作日</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                <div
                  className={cn('h-full rounded-full', barColor)}
                  style={{ width: `${Math.min(rate * 100, 100)}%` }}
                />
              </div>
              <div className="mt-1 text-[11px] text-muted">
                {total} 人天 · {headcount} 人
              </div>
              {isOver && (
                <div
                  className="mt-1 rounded bg-danger px-1 py-0.5 text-center text-[10px] font-medium text-white"
                  title={over
                    .map((o) => `${o.name} 累计${o.total}天/上限${o.workdays} 超${o.over}`)
                    .join('\n')}
                >
                  ⚠ {overCount}人超额
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
