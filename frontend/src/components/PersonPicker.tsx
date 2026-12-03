import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, Search } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { useDepartments } from '@/hooks/useApi'
import { usePeopleData } from '@/hooks/usePeopleData'
import { avatarColor, personInitial } from '@/lib/utils'
import type { Person } from '@/types'

const RENDER_CAP = 150

interface PersonPickerProps {
  onSelect: (person: Person) => void
  /** 需要排除的人员 id（矩阵添加人员时排除已在册） */
  exclude?: Set<string>
  children: ReactNode
  contentClassName?: string
}

export function PersonPicker({
  onSelect,
  exclude,
  children,
  contentClassName,
}: PersonPickerProps) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [deptId, setDeptId] = useState<string | null>(null)
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const { allFlat } = usePeopleData()
  const { data: departments } = useDepartments()

  // 打开时重置搜索状态并聚焦
  useEffect(() => {
    if (open) {
      setQ('')
      setDeptId(null)
      setHighlight(0)
      // 等 Popover 动画渲染后聚焦
      const t = setTimeout(() => inputRef.current?.focus(), 30)
      return () => clearTimeout(t)
    }
  }, [open])

  const results = useMemo(() => {
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean)
    const list: typeof allFlat = []
    for (const p of allFlat) {
      if (deptId && p.department_id !== deptId) continue
      if (exclude?.has(p.id)) continue
      if (tokens.length && !tokens.every((t) => p._hay.includes(t))) continue
      list.push(p)
      if (list.length >= RENDER_CAP) break
    }
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allFlat, q, deptId, exclude])

  // 高亮项滚动到可见区
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-idx="${highlight}"]`,
    )
    el?.scrollIntoView({ block: 'nearest' })
  }, [highlight])

  useEffect(() => {
    if (highlight >= results.length) setHighlight(0)
  }, [results.length, highlight])

  function select(person: Person) {
    onSelect(person)
    setOpen(false)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => (results.length ? (h + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => (results.length ? (h - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const p = results[highlight]
      if (p) select(p)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className={cn('w-[360px] p-0', contentClassName)}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {/* 搜索框 */}
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setHighlight(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="搜索姓名 / 部门 / 岗位 / 工号"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
          />
        </div>

        {/* 部门芯片 */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-border px-2 py-1.5">
          <button
            type="button"
            onClick={() => {
              setDeptId(null)
              setHighlight(0)
            }}
            className={cn(
              'shrink-0 rounded-full px-2.5 py-0.5 text-xs transition-colors',
              deptId === null
                ? 'bg-primary text-primary-fg'
                : 'bg-surface-3 text-muted-fg hover:bg-border',
            )}
          >
            全部
          </button>
          {(departments ?? []).map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setDeptId(d.id)
                setHighlight(0)
              }}
              className={cn(
                'shrink-0 rounded-full px-2.5 py-0.5 text-xs transition-colors',
                deptId === d.id
                  ? 'bg-primary text-primary-fg'
                  : 'bg-surface-3 text-muted-fg hover:bg-border',
              )}
            >
              {d.name}
            </button>
          ))}
        </div>

        {/* 结果列表 */}
        <div
          ref={listRef}
          className="max-h-[320px] overflow-y-auto py-1"
          role="listbox"
        >
          {results.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm text-muted">
              没有匹配的人员
            </div>
          ) : (
            results.map((p, idx) => (
              <button
                key={p.id}
                data-idx={idx}
                role="option"
                aria-selected={idx === highlight}
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => select(p)}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors',
                  idx === highlight ? 'bg-primary-50' : 'hover:bg-surface-2',
                )}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium text-white"
                  style={{ backgroundColor: avatarColor(p.id) }}
                >
                  {personInitial(p.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-foreground">
                    {p.name}
                    <span className="ml-1 text-xs text-muted">{p.id}</span>
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {p.department_name} · {p.position_name}
                  </span>
                </span>
                {idx === highlight && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))
          )}
        </div>

        {/* 底部计数 */}
        <div className="border-t border-border px-3 py-1.5 text-xs text-muted">
          共 {results.length} 人{results.length >= RENDER_CAP ? '（仅显示前 150）' : ''}
        </div>
      </PopoverContent>
    </Popover>
  )
}
