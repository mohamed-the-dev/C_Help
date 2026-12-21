import type { ReportCategory } from './index'

/** Who receives each Eco-Guardian report category. */
export const AUTHORITY_MAP: Record<ReportCategory, string> = {
  LITTER: 'Municipal Cleaning Authority',
  OIL_SPILL: 'Coastal Protection Agency',
  BROKEN_GLASS: 'Municipal Cleaning Authority',
  DROWNING_RISK: 'Lifeguard Command',
  ILLEGAL_BOATING: 'Coast Guard',
  OTHER: 'Beach Management Office',
}

export function routeReport(category: ReportCategory): string {
  return AUTHORITY_MAP[category]
}

/**
 * Impact constants for the Eco-GPS panel.
 * - A printed beach ticket uses ~2 sheets of paper.
 * - An average car emits ~0.192 kg CO₂ per km.
 * - Walking/cycling avoids the whole trip's emissions.
 * - The routing detour factor accounts for non-straight paths.
 */
export const IMPACT_CONSTANTS = {
  paperSheetsPerBooking: 2,
  co2KgPerKm: 0.192,
  detourFactor: 1.3,
  walkingSpeedKmh: 5,
} as const

export function estimateRouteImpact(km: number, minutes: number) {
  const safeKm = Math.max(0, km)
  return {
    distanceKm: Math.round(safeKm * 10) / 10,
    durationMin: Math.max(0, Math.round(minutes)),
    fuelSavedL: Math.round((safeKm * 0.08) * 100) / 100,
    co2SavedKg: Math.round(safeKm * IMPACT_CONSTANTS.co2KgPerKm * 100) / 100,
    paperSavedSheets: 0,
  }
}

/** Great-circle distance in kilometres. */
export function haversineKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLng = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Offline fallback when OSRM is unreachable. */
export function estimateRouteOffline(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const straight = haversineKm(from, to)
  const km = straight * IMPACT_CONSTANTS.detourFactor
  const minutes = (km / IMPACT_CONSTANTS.walkingSpeedKmh) * 60
  return estimateRouteImpact(km, minutes)
}
