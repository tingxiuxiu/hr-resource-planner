import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium leading-5',
  {
    variants: {
      variant: {
        default: 'bg-surface-3 text-muted-fg',
        epic: 'bg-epic-50 text-epic',
        capability: 'bg-capability-50 text-capability',
        feature: 'bg-feature-50 text-feature',
        story: 'bg-story-50 text-story',
        danger: 'bg-danger-50 text-danger-600',
        success: 'bg-emerald-50 text-emerald-700',
        outline: 'border border-border text-muted-fg bg-surface',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
