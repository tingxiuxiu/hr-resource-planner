import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** 合并 Tailwind 类名（解决冲突）。 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** 取姓名首字做头像。 */
export function personInitial(name: string | null | undefined): string {
  const s = (name ?? '').trim()
  return s ? s.slice(0, 1) : '?'
}

/** 10 色稳定头像色板，按 id 哈希取色。 */
const AVATAR_COLORS = [
  '#6366f1',
  '#a855f7',
  '#ec4899',
  '#f43f5e',
  '#f59e0b',
  '#10b981',
  '#14b8a6',
  '#3b82f6',
  '#0ea5e9',
  '#8b5cf6',
]
export function avatarColor(id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

/** 数字或空字符串安全转 number（空 => 0）。 */
export function toNumber(v: unknown): number {
  if (v === null || v === undefined || v === '') return 0
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/** 四舍五入保留 1 位小数。 */
export function round1(n: number): number {
  return Math.round(n * 10) / 10
}
