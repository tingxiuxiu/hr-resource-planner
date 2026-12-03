import { CalendarDays, ListTree, Users, Clock } from 'lucide-react'
import type { ProjectStats } from '@/types'

export function StatsCards({ stats }: { stats: ProjectStats }) {
  const cards = [
    {
      label: 'Story 数量',
      value: stats.story_count,
      icon: ListTree,
      tone: 'text-story',
    },
    {
      label: '人力条目',
      value: stats.manpower_count,
      icon: CalendarDays,
      tone: 'text-capability',
    },
    {
      label: '累计人天',
      value: stats.total_days,
      icon: Clock,
      tone: 'text-feature',
    },
    {
      label: '参与人员',
      value: stats.people_count,
      icon: Users,
      tone: 'text-epic',
    },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {cards.map((c) => (
        <div
          key={c.label}
          className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-3">
            <c.icon className={`h-5 w-5 ${c.tone}`} />
          </div>
          <div>
            <div className="text-2xl font-semibold text-foreground">{c.value}</div>
            <div className="text-xs text-muted">{c.label}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
