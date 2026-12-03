import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useImportTree } from '@/hooks/useApi'
import type { ImportNode, ImportPayload, WbsLevel } from '@/types'

/** 示例 Mock：与后端 mock 数据结构一致的四级树（来源 jira-mock）。 */
const SAMPLE: ImportPayload = {
  source: 'jira-mock',
  nodes: [
    {
      key: 'DEMO-E1',
      name: '会员中台',
      level: 'epic' as WbsLevel,
      children: [
        {
          key: 'DEMO-C1',
          name: '账号与认证',
          level: 'capability' as WbsLevel,
          children: [
            {
              key: 'DEMO-F1',
              name: '统一登录',
              level: 'feature' as WbsLevel,
              children: [
                { key: 'DEMO-S1', name: '手机号验证码登录', level: 'story' as WbsLevel, children: [] },
                { key: 'DEMO-S2', name: '第三方账号登录', level: 'story' as WbsLevel, children: [] },
              ],
            },
          ],
        },
      ],
    },
    {
      key: 'DEMO-E2',
      name: '交易中台',
      level: 'epic' as WbsLevel,
      children: [
        {
          key: 'DEMO-C2',
          name: '支付能力',
          level: 'capability' as WbsLevel,
          children: [
            {
              key: 'DEMO-F2',
              name: '收银台',
              level: 'feature' as WbsLevel,
              children: [
                { key: 'DEMO-S3', name: '聚合支付下单', level: 'story' as WbsLevel, children: [] },
              ],
            },
          ],
        },
      ],
    },
  ],
}

const SAMPLE_TEXT = JSON.stringify(SAMPLE, null, 2)

const LEVELS: WbsLevel[] = ['epic', 'capability', 'feature', 'story']

function validate(node: ImportNode, depth: number): string | null {
  if (!node.name) return `第 ${depth + 1} 层存在空 name`
  if (!LEVELS.includes(node.level)) return `非法层级：${node.level}`
  // 校验父子层级顺序
  for (const c of node.children ?? []) {
    const err = validate(c, depth + 1)
    if (err) return err
    if (LEVELS.indexOf(c.level) !== LEVELS.indexOf(node.level) + 1) {
      return `层级顺序错误：${node.level} 下不能直接挂 ${c.level}`
    }
  }
  return null
}

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string | null
  projectName?: string
}

export function ImportDialog({ open, onOpenChange, projectId, projectName }: Props) {
  const [text, setText] = useState(SAMPLE_TEXT)
  const importMut = useImportTree(projectId ?? '')

  useEffect(() => {
    if (open) setText(SAMPLE_TEXT)
  }, [open])

  function submit() {
    if (!projectId) return
    let payload: ImportPayload
    try {
      payload = JSON.parse(text) as ImportPayload
    } catch {
      toast.error('JSON 解析失败，请检查格式')
      return
    }
    if (!Array.isArray(payload.nodes) || payload.nodes.length === 0) {
      toast.error('nodes 不能为空')
      return
    }
    for (const n of payload.nodes) {
      if (n.level !== 'epic') {
        toast.error('顶层节点必须是 epic')
        return
      }
      const err = validate(n, 0)
      if (err) {
        toast.error(err)
        return
      }
    }
    importMut.mutate(
      { source: payload.source ?? 'jira-mock', nodes: payload.nodes },
      {
        onSuccess: () => {
          toast.success('Jira 层级导入成功')
          onOpenChange(false)
        },
        onError: (err) => toast.error(`导入失败：${(err as Error).message}`),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>导入 Jira 需求层级</DialogTitle>
          <DialogDescription>
            层级为 Epic → Capability → Feature → Story 四级，导入后只读。
            {projectName ? `当前项目：${projectName}` : ''}
            可粘贴 Jira 导出的 JSON，或直接使用下方示例 Mock。
          </DialogDescription>
        </DialogHeader>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          className="h-72 w-full resize-none rounded-lg border border-border bg-surface-2 p-3 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <DialogFooter>
          <Button variant="ghost" onClick={() => setText(SAMPLE_TEXT)}>
            重置为示例
          </Button>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            onClick={submit}
            disabled={!projectId || importMut.isPending}
          >
            {importMut.isPending ? '导入中…' : '导入'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
