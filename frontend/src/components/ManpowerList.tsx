import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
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

interface Row {
  lid: string // 本地临时 id
  personId: string | null
  month: number
  days: number | null
}

let lidSeq = 0
const newLid = () => `r${++lidSeq}`

export function ManpowerList({ story, tree, monthWorkdays, filterMonth }: Props) {
  const { personMap } = usePeopleData()
  const { mutate, isPending } = useUpsertManpower(story.project_id)

  const [rows, setRows] = useState<Row[]>([])
  const originalRef = useRef<Set<string>>(new Set())
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const init: Row[] = story.manpower
      .filter((e) => !filterMonth || e.month === filterMonth)
      .map((e) => ({
        lid: newLid(),
        personId: e.person_id,
        month: e.month,
        days: e.days,
      }))
    setRows(init)
    originalRef.current = new Set(story.manpower.map((e) => pmKey(e.person_id, e.month)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.id, filterMonth])

  // 本 story 期望的单元格集合
  const desired = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of rows) {
      if (r.personId && r.days != null && r.days > 0) {
        m.set(pmKey(r.personId, r.month), r.days)
      }
    }
    return m
  }, [rows])

  // 跨 story 累计（用本 story 期望值替换其贡献）
  const crossMonth = useMemo(() => {
    const base = buildPersonMonthMap(tree)
    for (const e of story.manpower) {
      const k = pmKey(e.person_id, e.month)
      const v = (base.get(k) ?? 0) - Number(e.days)
      if (v > 0) base.set(k, v)
      else base.delete(k)
    }
    for (const [k, v] of desired) base.set(k, (base.get(k) ?? 0) + v)
    return base
  }, [tree, story.manpower, desired])

  function schedulePersist() {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(persist, 350)
  }

  function persist() {
    const orig = originalRef.current
    const cells: { person_id: string; month: number; days: number | null }[] = []
    // upsert 期望
    for (const [k, d] of desired) {
      const { pid, month } = parseKey(k)
      cells.push({ person_id: pid, month, days: d })
    }
    // 删除已不存在的旧单元格
    for (const k of orig) {
      if (!desired.has(k)) {
        const { pid, month } = parseKey(k)
        cells.push({ person_id: pid, month, days: null })
      }
    }
    if (cells.length === 0) return
    mutate(
      { storyId: story.id, cells },
      {
        onSuccess: () => {
          originalRef.current = new Set(desired.keys())
        },
        onError: (err) => toast.error(`保存失败：${(err as Error).message}`),
      },
    )
  }

  function updateRow(lid: string, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.lid === lid ? { ...r, ...patch } : r)))
    schedulePersist()
  }

  function deleteRow(lid: string) {
    setRows((prev) => prev.filter((r) => r.lid !== lid))
    schedulePersist()
  }

  function addRow() {
    setRows((prev) => [
      ...prev,
      { lid: newLid(), personId: null, month: filterMonth ?? 1, days: null },
    ])
  }

  return (
    <div className="space-y-1 rounded-lg border border-border bg-surface-2 p-2">
      {rows.map((r) => {
        const p = r.personId ? personMap.get(r.personId) : undefined
        const cap = monthWorkdays[r.month - 1] ?? 0
        const total = r.personId ? crossMonth.get(pmKey(r.personId, r.month)) ?? 0 : 0
        const over = (r.days ?? 0) > cap || total > cap
        return (
          <div
            key={r.lid}
            className={cn(
              'grid grid-cols-[1fr_110px_100px_40px] items-center gap-2 rounded-md px-2 py-1.5',
              over && 'bg-danger-50',
            )}
          >
            {/* 人员选择器触发 */}
            <PersonPicker
              onSelect={(person: Person) => updateRow(r.lid, { personId: person.id })}
              exclude={new Set(
                rows.filter((x) => x.lid !== r.lid && x.personId).map((x) => x.personId!),
              )}
            >
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md border border-border bg-surface px-2 py-1.5 text-left text-sm hover:bg-surface-3"
              >
                {p ? (
                  <>
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-medium text-white"
                      style={{ backgroundColor: avatarColor(p.id) }}
                    >
                      {personInitial(p.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-foreground">{p.name}</span>
                      <span className="block truncate text-[10px] text-muted">
                        {p.department_name} · {p.position_name}
                      </span>
                    </span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation()
                        updateRow(r.lid, { personId: null })
                      }}
                      className="rounded p-0.5 text-muted hover:bg-surface-3 hover:text-foreground"
                      title="清除人员"
                    >
                      <X className="h-3.5 w-3.5" />
                    </span>
                  </>
                ) : (
                  <span className="text-muted">选择人员…</span>
                )}
              </button>
            </PersonPicker>

            {/* 月份 */}
            <select
              value={r.month}
              onChange={(e) => updateRow(r.lid, { month: Number(e.target.value) })}
              className="h-8 rounded-md border border-border bg-surface px-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {m} 月
                </option>
              ))}
            </select>

            {/* 天数 */}
            <input
              value={r.days ?? ''}
              onChange={(e) =>
                updateRow(r.lid, {
                  days: e.target.value === '' ? null : toNumber(e.target.value),
                })
              }
              inputMode="decimal"
              placeholder="人天"
              className={cn(
                'h-8 w-full rounded-md border px-1.5 text-center text-sm focus:outline-none focus:ring-2 focus:ring-primary/50',
                over
                  ? 'border-danger bg-danger-50 text-danger-600'
                  : 'border-border bg-surface text-foreground',
              )}
              title={
                over
                  ? `${p?.name ?? ''} ${r.month}月累计 ${total} 天 / 上限 ${cap} 工作日`
                  : undefined
              }
            />

            {/* 操作 */}
            <button
              type="button"
              onClick={() => deleteRow(r.lid)}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-danger-50 hover:text-danger"
              title="删除该条"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
      {rows.length === 0 && (
        <div className="px-2 py-6 text-center text-sm text-muted">
          暂无人力安排，点击下方按钮添加
        </div>
      )}
      <div className="flex items-center justify-between px-1 pt-1">
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-primary hover:bg-primary-50"
        >
          <Plus className="h-3.5 w-3.5" /> 添加人力
        </button>
        {isPending && <span className="text-xs text-primary">保存中…</span>}
      </div>
    </div>
  )
}

function parseKey(k: string): { pid: string; month: number } {
  const idx = k.lastIndexOf(':')
  return { pid: k.slice(0, idx), month: Number(k.slice(idx + 1)) }
}
