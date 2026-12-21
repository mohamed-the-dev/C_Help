import type { Flag, FlagOverride } from './index'

/** Turbidity thresholds in NTU, inclusive upper bounds. */
export const FLAG_THRESHOLDS = { greenMax: 30, yellowMax: 60 } as const

/**
 * Manual overrides win while they are still valid. Expired overrides are
 * ignored and the reading drives the flag again.
 */
export function classifyFlag(
  turbidityNTU: number,
  override?: FlagOverride | null,
  now: Date = new Date(),
): Flag {
  if (override && override.expiresAt.getTime() > now.getTime()) return override.flag
  if (turbidityNTU <= FLAG_THRESHOLDS.greenMax) return 'GREEN'
  if (turbidityNTU <= FLAG_THRESHOLDS.yellowMax) return 'YELLOW'
  return 'RED'
}

export const FLAG_COLORS: Record<Flag, string> = {
  GREEN: '#16a34a',
  YELLOW: '#eab308',
  RED: '#dc2626',
}

export const FLAG_LABELS: Record<Flag, string> = {
  GREEN: 'Safe to swim',
  YELLOW: 'Caution — weak swimmers stay out',
  RED: 'Closed — do not enter the water',
}
