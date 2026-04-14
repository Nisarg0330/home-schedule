import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/cn'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:   'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive: 'border-transparent bg-destructive text-destructive-foreground',
        outline:   'text-foreground',
        success:   'border-transparent bg-success text-success-foreground',
        warning:   'border-transparent bg-warning text-warning-foreground',
        blue:   'bg-[oklch(0.93_0.05_264)] text-[oklch(0.38_0.15_264)] border-[oklch(0.86_0.07_264)]',
        green:  'bg-[oklch(0.93_0.07_155)] text-[oklch(0.38_0.14_155)] border-[oklch(0.86_0.09_155)]',
        amber:  'bg-[oklch(0.96_0.08_80)]  text-[oklch(0.5_0.15_60)]   border-[oklch(0.9_0.1_80)]',
        red:    'bg-[oklch(0.95_0.05_27)]  text-[oklch(0.48_0.2_27)]   border-[oklch(0.88_0.08_27)]',
        gray:   'bg-[oklch(0.94_0_0)]      text-[oklch(0.46_0.01_0)]   border-[oklch(0.88_0_0)]',
        purple: 'bg-[oklch(0.93_0.07_300)] text-[oklch(0.42_0.17_300)] border-[oklch(0.86_0.1_300)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
