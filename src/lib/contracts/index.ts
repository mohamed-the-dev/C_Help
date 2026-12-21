import { z } from 'zod'

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */

export const FlagSchema = z.enum(['GREEN', 'YELLOW', 'RED'])
export type Flag = z.infer<typeof FlagSchema>

export const ReportCategorySchema = z.enum([
  'LITTER',
  'OIL_SPILL',
  'BROKEN_GLASS',
  'DROWNING_RISK',
  'ILLEGAL_BOATING',
  'OTHER',
])
export type ReportCategory = z.infer<typeof ReportCategorySchema>

export const ReportStatusSchema = z.enum(['OPEN', 'VERIFIED', 'REJECTED'])
export type ReportStatus = z.infer<typeof ReportStatusSchema>

export const BookingStatusSchema = z.enum(['ACTIVE', 'SCANNED', 'CANCELLED'])
export type BookingStatus = z.infer<typeof BookingStatusSchema>

export const RewardIdSchema = z.enum(['FREE_DRINK', 'TOWEL_KIT'])
export type RewardId = z.infer<typeof RewardIdSchema>

/* ------------------------------------------------------------------ */
/* Buoy reading — aliases accepted so the original spec JSON works     */
/* unchanged.                                                          */
/* ------------------------------------------------------------------ */

export const FlagOverrideSchema = z.object({
  flag: FlagSchema,
  expiresAt: z.coerce.date(),
})
export type FlagOverride = z.infer<typeof FlagOverrideSchema>

export const BuoyReadingInputSchema = z.object({
  deviceId: z.string().min(1),
  beachId: z.string().min(1),
  timestamp: z.coerce.date(),
  turbidityNTU: z.number().min(0).max(2000),
  temperatureC: z.number().min(-10).max(60),
  batteryPct: z.number().min(0).max(100),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  flagOverride: FlagOverrideSchema.nullable().optional(),
})
export type BuoyReadingInput = z.infer<typeof BuoyReadingInputSchema>

/**
 * Map the field names used by the hardware spec onto our canonical
 * camelCase contract. Unknown keys are ignored, not rejected.
 */
export function normalizeBuoyReading(raw: Record<string, unknown>): unknown {
  const pick = (...keys: string[]) => {
    for (const key of keys) if (raw[key] !== undefined) return raw[key]
    return undefined
  }

  const turbidity = pick('turbidityNTU', 'turbidity_ntu', 'ntu', 'turbidity')
  const flagOverrideRaw = pick('flagOverride', 'flag_override')
  let flagOverride: unknown = flagOverrideRaw ?? null

  if (flagOverrideRaw && typeof flagOverrideRaw === 'object') {
    const o = flagOverrideRaw as Record<string, unknown>
    flagOverride = {
      flag: o.flag ?? o.Flag,
      expiresAt: o.expiresAt ?? o.expires_at ?? o.until,
    }
  }

  return {
    deviceId: pick('deviceId', 'device_id', 'device'),
    beachId: pick('beachId', 'beach_id', 'beach'),
    timestamp: pick('timestamp', 'time', 'recordedAt', 'recorded_at') ?? new Date().toISOString(),
    turbidityNTU: turbidity,
    temperatureC: pick('temperatureC', 'temperature_c', 'tempC', 'temp', 'temperature'),
    batteryPct: pick('batteryPct', 'battery_pct', 'battery'),
    latitude: pick('latitude', 'lat'),
    longitude: pick('longitude', 'lng', 'lon'),
    flagOverride,
  }
}

/* ------------------------------------------------------------------ */
/* View models                                                         */
/* ------------------------------------------------------------------ */

export const BeachVM = z.object({
  id: z.string(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  familyFriendly: z.boolean(),
  shallowWater: z.boolean(),
  flag: FlagSchema,
  turbidityNTU: z.number(),
  temperatureC: z.number(),
  batteryPct: z.number(),
  occupancy: z.number().int().min(0).max(100),
  incoming: z.number().int().min(0),
  predictedOccupancy: z.number().int().min(0).max(100),
  lastReadingAt: z.string().nullable(),
})
export type BeachVM = z.infer<typeof BeachVM>

export const BookingVM = z.object({
  id: z.string(),
  beachId: z.string(),
  spotCode: z.string(),
  spotType: z.enum(['ROW', 'UMBRELLA']),
  status: BookingStatusSchema,
  visitorName: z.string(),
  createdAt: z.string(),
  scannedAt: z.string().nullable(),
  cleaned: z.boolean(),
  qrPayload: z.string(),
})
export type BookingVM = z.infer<typeof BookingVM>

export const RatingVM = z.object({
  id: z.string(),
  beachId: z.string(),
  cleanliness: z.number().int().min(1).max(5),
  safety: z.number().int().min(1).max(5),
  dataAccuracy: z.number().int().min(1).max(5),
  createdAt: z.string(),
})
export type RatingVM = z.infer<typeof RatingVM>

export const ReportVM = z.object({
  id: z.string(),
  beachId: z.string(),
  category: ReportCategorySchema,
  note: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  photoUrl: z.string().nullable(),
  authority: z.string(),
  status: ReportStatusSchema,
  createdAt: z.string(),
  verifiedAt: z.string().nullable(),
})
export type ReportVM = z.infer<typeof ReportVM>

export const AlertVM = z.object({
  id: z.string(),
  kind: z.enum(['CALIBRATION', 'REPORT', 'SYSTEM']),
  severity: z.enum(['INFO', 'WARN', 'CRITICAL']),
  message: z.string(),
  beachId: z.string().nullable(),
  status: z.enum(['OPEN', 'RESOLVED']),
  createdAt: z.string(),
})
export type AlertVM = z.infer<typeof AlertVM>

/* ------------------------------------------------------------------ */
/* Command inputs                                                      */
/* ------------------------------------------------------------------ */

export const CreateBookingInputSchema = z.object({
  beachId: z.string().min(1),
  spotCode: z.string().min(1),
  spotType: z.enum(['ROW', 'UMBRELLA']),
  visitorName: z.string().min(1).max(80),
})
export type CreateBookingInput = z.infer<typeof CreateBookingInputSchema>

export const CreateRatingInputSchema = z.object({
  beachId: z.string().min(1),
  cleanliness: z.number().int().min(1).max(5),
  safety: z.number().int().min(1).max(5),
  dataAccuracy: z.number().int().min(1).max(5),
})
export type CreateRatingInput = z.infer<typeof CreateRatingInputSchema>

export const CreateReportInputSchema = z.object({
  beachId: z.string().min(1),
  category: ReportCategorySchema,
  note: z.string().max(500).default(''),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  photoUrl: z.string().url().nullable().optional(),
})
export type CreateReportInput = z.infer<typeof CreateReportInputSchema>

/* ------------------------------------------------------------------ */
/* API error envelope (one shape everywhere)                           */
/* ------------------------------------------------------------------ */

export const ApiErrorCodeSchema = z.enum([
  'BAD_REQUEST',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'UNPROCESSABLE',
  'INTERNAL',
])
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>

export const ApiErrorSchema = z.object({
  error: z.object({
    code: ApiErrorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
  }),
})
export type ApiError = z.infer<typeof ApiErrorSchema>

/* ------------------------------------------------------------------ */
/* Aggregates                                                          */
/* ------------------------------------------------------------------ */

export const ImpactVM = z.object({
  bookings: z.number().int(),
  paperSavedSheets: z.number().int(),
  co2SavedKg: z.number(),
  verifiedReports: z.number().int(),
  hotspotsResolved: z.number().int(),
  pointsTotal: z.number().int(),
})
export type ImpactVM = z.infer<typeof ImpactVM>
