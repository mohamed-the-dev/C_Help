import { describe, expect, it } from 'vitest'
import { classifyFlag } from './flags'
import { predictOccupancy, PREDICTION } from './prediction'
import { estimateRouteOffline, routeReport } from './routing'

describe('classifyFlag', () => {
  it('uses NTU thresholds', () => {
    expect(classifyFlag(0)).toBe('GREEN')
    expect(classifyFlag(30)).toBe('GREEN')
    expect(classifyFlag(31)).toBe('YELLOW')
    expect(classifyFlag(60)).toBe('YELLOW')
    expect(classifyFlag(61)).toBe('RED')
  })

  it('honours a live manual override', () => {
    const override = { flag: 'RED' as const, expiresAt: new Date('2099-01-01') }
    expect(classifyFlag(5, override, new Date('2026-01-01'))).toBe('RED')
  })

  it('ignores an expired override', () => {
    const override = { flag: 'RED' as const, expiresAt: new Date('2020-01-01') }
    expect(classifyFlag(5, override, new Date('2026-01-01'))).toBe('GREEN')
  })
})

describe('predictOccupancy', () => {
  it('applies alpha and clamps to 100', () => {
    const midday = new Date('2026-07-01T12:00:00')
    expect(predictOccupancy(40, 10, midday)).toBe(
      Math.round(40 + 10 * PREDICTION.incomingAlpha + PREDICTION.peakBoost),
    )
    expect(predictOccupancy(99, 50, midday)).toBe(100)
  })

  it('skips the peak boost outside the window', () => {
    const night = new Date('2026-07-01T22:00:00')
    expect(predictOccupancy(40, 10, night)).toBe(
      Math.round(40 + 10 * PREDICTION.incomingAlpha),
    )
  })
})

describe('routing', () => {
  it('routes categories to authorities', () => {
    expect(routeReport('DROWNING_RISK')).toBe('Lifeguard Command')
    expect(routeReport('OIL_SPILL')).toBe('Coastal Protection Agency')
  })

  it('gives a deterministic offline estimate', () => {
    const a = { latitude: 31.2, longitude: 29.9 }
    const b = { latitude: 31.21, longitude: 29.91 }
    const r = estimateRouteOffline(a, b)
    expect(r.distanceKm).toBeGreaterThan(0)
    expect(r.co2SavedKg).toBeGreaterThan(0)
    expect(r.durationMin).toBeGreaterThan(0)
  })
})
