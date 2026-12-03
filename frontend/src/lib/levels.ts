import type { WbsLevel } from '@/types'

export interface LevelMeta {
  key: WbsLevel
  label: string
  /** Badge variant 名 */
  badge: 'epic' | 'capability' | 'feature' | 'story'
  /** 文字色 token（用于名称前的色条/圆点） */
  text: string
  bg: string
}

export const LEVELS: Record<WbsLevel, LevelMeta> = {
  epic: { key: 'epic', label: 'Epic', badge: 'epic', text: 'text-epic', bg: 'bg-epic' },
  capability: {
    key: 'capability',
    label: 'Capability',
    badge: 'capability',
    text: 'text-capability',
    bg: 'bg-capability',
  },
  feature: { key: 'feature', label: 'Feature', badge: 'feature', text: 'text-feature', bg: 'bg-feature' },
  story: { key: 'story', label: 'Story', badge: 'story', text: 'text-story', bg: 'bg-story' },
}

export const LEVEL_ORDER: WbsLevel[] = ['epic', 'capability', 'feature', 'story']

export function levelMeta(level: string): LevelMeta {
  return LEVELS[level as WbsLevel] ?? LEVELS.story
}
