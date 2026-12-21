/** Tunable model constants — documented here so demos are reproducible. */
export const PREDICTION = {
  /** Weight applied to the incoming-swimmer count. */
  incomingAlpha: 0.6,
  /** Extra load during the daily peak window (11:00–16:00 local). */
  peakBoost: 12,
  peakStartHour: 11,
  peakEndHour: 16,
} as const

/**
 * Simple, explainable occupancy forecast used by the Command Center.
 * Always clamps to [0, 100].
 */
export function predictOccupancy(
  current: number,
  incoming: number,
  date: Date = new Date(),
): number {
  const hour = date.getHours()
  const isPeak = hour >= PREDICTION.peakStartHour && hour < PREDICTION.peakEndHour
  const timeWeight = isPeak ? PREDICTION.peakBoost : 0
  const raw = current + incoming * PREDICTION.incomingAlpha + timeWeight
  return Math.max(0, Math.min(100, Math.round(raw)))
}
