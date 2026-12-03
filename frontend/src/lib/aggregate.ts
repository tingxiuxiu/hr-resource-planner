import type { WbsTreeNode } from '@/types'

export function pmKey(personId: string, month: number): string {
  return `${personId}:${month}`
}

/** 遍历整棵树所有 story 的人力条目，累计人-月工天（跨 story）。 */
export function buildPersonMonthMap(nodes: WbsTreeNode[]): Map<string, number> {
  const map = new Map<string, number>()
  const walk = (list: WbsTreeNode[]) => {
    for (const n of list) {
      if (n.level === 'story') {
        for (const m of n.manpower) {
          const k = pmKey(m.person_id, m.month)
          map.set(k, (map.get(k) ?? 0) + Number(m.days) || 0)
        }
      }
      if (n.children?.length) walk(n.children)
    }
  }
  walk(nodes)
  return map
}

/** 合并草稿：draft 覆盖/新增人-月值（用于输入中的即时计算）。 */
export function mergeDrafts(
  base: Map<string, number>,
  drafts: Map<string, number | null>,
): Map<string, number> {
  const next = new Map(base)
  for (const [k, v] of drafts) {
    if (v === null || Number.isNaN(v)) next.delete(k)
    else next.set(k, (next.get(k) ?? 0) + v)
  }
  return next
}

export function monthOverList(
  personMonth: Map<string, number>,
  month: number,
  workdays: number,
): { key: string; total: number }[] {
  const out: { key: string; total: number }[] = []
  for (const [k, total] of personMonth) {
    if (k.endsWith(`:${month}`) && total > workdays) out.push({ key: k, total })
  }
  return out
}
