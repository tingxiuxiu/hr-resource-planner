import { useEffect, useMemo, useRef, useState } from 'react'
import { UserPlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PersonPicker } from '@/components/PersonPicker'
import { useUpsertManpower } from '@/hooks/useApi'
import { usePeopleData } from '@/hooks/usePeopleData'
import { avatarColor, cn, personInitial, toNumber } from '@/lib/utils'
import { buildPersonMonthMap, pmKey } from '@/lib/aggregate'
import type { Person, WbsTreeNode } from '@/types'

interface Props {
  story: WbsTreeNode
  tree: WbsTreeNode[]
  monthWorkdays: number[]
  filterMonth: number | null
}

function parseKey(k: string): { pid: string; month: number } {
  const idx = k.lastIndexOf(':')
  return { pid: k.slice(0, idx), month: Number(k.slice(idx + 1)) }
}

export function ManpowerMatrix({ story, tree, monthWorkdays, filterMonth }: Props) {
  const { personMap } = usePeopleData()
  const { mutate, isPending } = useUpsertManpower(story.project_id)

  const months = useMemo(
    () => (filterMonth ? [filterMonth] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
    [filterMonth],
  )

  // 本地 roster（在册人员，含未排期）与单元格值（会话内真值）
  const [roster, setRoster] = useState<string[]>(story.people)
  const [values, setValues] = useState<Map<string, number>>(new Map())
  const dirtyRef = useRef<Set<string>>(new Set())
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // story 切换时重置本地状态
  useEffect(() => {
    setRoster(story.people)
    const m = new Map<string, number>()
    for (const e of story.manpower) {
      if (e.days > 0) m.set(pmKey(e.person_id, e.month), Number(e.days))
    }
    setValues(m)
    dirtyRef.current.clear()
  }, [story.id, story.people, story.manpower])

  // 跨 story 的人-月累计：以树为基底，用本 story 本地值替换其贡献
  const crossMonth = useMemo(() => {
    const base = buildPersonMonthMap(tree)
    for (const e of story.manpower) {
      const k = pmKey(e.person_id, e.month)
      const v = (base.get(k) ?? 0) - Number(e.days)
      if (v > 0) base.set(k, v)
      else base.delete(k)
    }
    for (const [k, v] of values) {
      if (v > 0) base.set(k, (base.get(k) ?? 0) + v)
    }
    return base
  }, [tree, story.manpower, values])

  function scheduleFlush() {
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current)
    flushTimerRef.current = setTimeout(flush, 350)
  }

  function flush() {
    const cells: { person_id: string; month: number; days: number | null }[] = []
    const dirty = dirtyRef.current
    if (dirty.size === 0) return
    for (const k of dirty) {
      const { pid, month } = parseKey(k)
      cells.push({ person_id: pid, month, days: values.get(k) ?? null })
    }
    dirty.clear()
    mutate(
      { storyId: story.id, cells },
      {
        onError: (err) => toast.error(`保存失败：${(err as Error).message}`),
      },
    )
  }

  function onCellChange(pid: string, month: number, raw: string) {
    const k = pmKey(pid, month)
    setValues((prev) => {
      const next = new Map(prev)
      const n = toNumber(raw)
      if (raw === '' || n <= 0) next.delete(k)
      else next.set(k, n)
      return next
    })
    dirtyRef.current.add(k)
    scheduleFlush()
  }

  function addPerson(p: Person) {
    setRoster((prev) => (prev.includes(p.id) ? prev : [...prev, p.id]))
  }

  function removePerson(pid: string) {
    if (!confirm('从该 Story 移除该人员？其已排的人天将被清除。')) return
    // 删除该人员在本 story 所有月份的条目
    const cells: { person_id: string; month: number; days: null }[] = []
    for (let m = 1; m <= 12; m++) {
      cells.push({ person_id: pid, month: m, days: null })
    }
    mutate(
      { storyId: story.id, cells },
      {
        onSuccess: () => {
          setRoster((prev) => prev.filter((id) => id !== pid))
          setValues((prev) => {
            const next = new Map(prev)
            for (let m = 1; m <= 12; m++) next.delete(pmKey(pid, m))
            return next
          })
          toast.success('已移除人员')
        },
        onError: (err) => toast.error(`移除失败：${(err as Error).message}`),
      },
    )
  }

  // 行合计 / 列合计
  const colTotals = useMemo(() => {
    const map = new Map<number, number>()
    for (const m of months) map.set(m, 0)
    for (const [k, v] of values) {
      const { month } = parseKey(k)
      if (map.has(month)) map.set(month, (map.get(month) ?? 0) + v)
    }
    return map
  }, [values, months])

  function rowTotal(pid: string): number {
    let s = 0
    for (const m of months) s += values.get(pmKey(pid, m)) ?? 0
    return s
  }
  function rowOver(pid: string): boolean {
    return months.some((m) => (crossMonth.get(pmKey(pid, m)) ?? 0) > (monthWorkdays[m - 1] ?? 0))
  }

  const grandTotal = months.reduce((s, m) => s + (colTotals.get(m) ?? 0), 0)
  const nameColWidth = filterMonth ? 180 : 200
  const gridTemplate = `${nameColWidth}px repeat(${months.length}, 56px) 64px 56px`

  return (
    <div className="rounded-lg border border-border bg-surface-2">
      {/* 工具栏 */}
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <div className="text-xs text-muted">
          人员 × 月份矩阵 · 共 {roster.length} 人
          {filterMonth ? ` · 仅显示 ${filterMonth} 月` : ''}
          {isPending && <span className="ml-2 text-primary">保存中…</span>}
        </div>
        <PersonPicker onSelect={addPerson} exclude={new Set(roster)}>
          <Button size="sm" variant="outline">
            <UserPlus className="h-3.5 w-3.5" /> 添加人员
          </Button>
        </PersonPicker>
      </div>

      {/* 滚动区 */}
      <div className="overflow-x-auto">
        {roster.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted">
            还没有添加人员，点击右上角「添加人员」开始排期
          </div>
        ) : (
          <div className="min-w-max">
            {/* 表头 */}
            <div
              className="sticky top-0 z-30 grid bg-surface-3 text-xs font-medium text-muted-fg"
              style={{ gridTemplateColumns: gridTemplate }}
            >
              <div className="sticky left-0 z-40 border-b border-r border-border bg-surface-3 px-2 py-2">
                人员（部门 · 岗位）
              </div>
              {months.map((m) => (
                <div
                  key={m}
                  className="border-b border-r border-border px-1 py-2 text-center"
                  title={`${m}月 · ${monthWorkdays[m - 1]} 工作日`}
                >
                  {m}月
                  <div className="text-[10px] font-normal text-muted">
                    {monthWorkdays[m - 1]}
                  </div>
                </div>
              ))}
              <div className="border-b border-r border-border px-1 py-2 text-center">合计</div>
              <div className="border-b border-border px-1 py-2 text-center">操作</div>
            </div>

            {/* 数据行 */}
            {roster.map((pid) => {
              const p = personMap.get(pid)
              const rTotal = rowTotal(pid)
              const rOver = rowOver(pid)
              return (
                <div
                  key={pid}
                  className="grid text-sm"
                  style={{ gridTemplateColumns: gridTemplate }}
                >
                  <div
                    className={cn(
                      'sticky left-0 z-20 flex items-center gap-2 border-b border-r border-border bg-surface px-2 py-1.5',
                    )}
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-medium text-white"
                      style={{ backgroundColor: avatarColor(pid) }}
                    >
                      {personInitial(p?.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-foreground">
                        {p?.name ?? pid}
                      </span>
                      <span className="block truncate text-[10px] text-muted">
                        {p?.department_name} · {p?.position_name}
                      </span>
                    </span>
                  </div>
                  {months.map((m) => {
                    const k = pmKey(pid, m)
                    const val = values.get(k)
                    const cap = monthWorkdays[m - 1] ?? 0
                    const total = crossMonth.get(k) ?? 0
                    const over = (val ?? 0) > cap || total > cap
                    return (
                      <div
                        key={m}
                        className={cn(
                          'border-b border-r border-border p-0.5',
                          over && 'mcell-over',
                        )}
                      >
                        <input
                          value={val ?? ''}
                          onChange={(e) => onCellChange(pid, m, e.target.value)}
                          inputMode="decimal"
                          placeholder="—"
                          title={
                            over
                              ? `${p?.name ?? pid} ${m}月累计 ${total} 天 / 上限 ${cap} 工作日`
                              : undefined
                          }
                          className={cn(
                            'h-7 w-full rounded bg-transparent text-center text-xs outline-none focus:bg-surface',
                            over ? 'text-danger-600' : 'text-foreground',
                          )}
                        />
                      </div>
                    )
                  })}
                  <div
                    className={cn(
                      'mrow-total border-b border-r border-border px-1 py-1.5 text-center text-xs',
                      rOver && 'over',
                    )}
                  >
                    {rTotal || ''}
                  </div>
                  <div className="border-b border-border px-1 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => removePerson(pid)}
                      className="text-muted hover:text-danger"
                      title="移除该人员"
                    >
                      <X className="mx-auto h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}

            {/* 月度合计行 */}
            <div
              className="grid bg-surface-3 text-xs font-medium text-muted-fg"
              style={{ gridTemplateColumns: gridTemplate }}
            >
              <div className="sticky left-0 z-20 border-r border-border bg-surface-3 px-2 py-2">
                月度合计
              </div>
              {months.map((m) => (
                <div
                  key={m}
                  className="border-r border-border px-1 py-2 text-center"
                >
                  {colTotals.get(m) ?? 0}
                </div>
              ))}
              <div className="border-r border-border px-1 py-2 text-center">
                {grandTotal}
              </div>
              <div className="px-1 py-2" />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
