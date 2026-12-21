import type { Flag } from '@/lib/contracts'
import { FLAG_LABELS } from '@/lib/contracts/flags'
import { cn } from '@/lib/utils'

const STYLES: Record<Flag, string> = {
  GREEN: 'bg-[var(--signal-green)]',
  YELLOW: 'bg-[var(--signal-amber)]',
  RED: 'bg-[var(--signal-red)]',
}

export function FlagBadge({
  flag,
  size = 'md',
  showLabel = true,
}: {
  flag: Flag
  size?: 'sm' | 'md'
  showLabel?: boolean
}) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        aria-hidden
        className={cn(
          'inline-block rounded-full',
          STYLES[flag],
          size === 'sm' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5',
        )}
      />
      {showLabel && (
        <span className={cn('font-semibold', size === 'sm' ? 'text-xs' : 'text-sm')}>
          {flag}
        </span>
      )}
    </span>
  )
}

export function FlagDescription({ flag }: { flag: Flag }) {
  return <span className="text-sm text-ink/65">{FLAG_LABELS[flag]}</span>
}
