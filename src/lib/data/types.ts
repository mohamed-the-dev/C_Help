import type {
  AlertVM,
  BookingVM,
  Flag,
  FlagOverride,
  ReportVM,
} from '@/lib/contracts'

export interface Beach {
  id: string
  name: string
  latitude: number
  longitude: number
  familyFriendly: boolean
  shallowWater: boolean
}

export interface BeachState {
  beachId: string
  flag: Flag
  turbidityNTU: number
  temperatureC: number
  batteryPct: number
  occupancy: number
  incoming: number
  predictedOccupancy: number
  lastReadingAt: string | null
  flagOverride: FlagOverride | null
}

export interface Reading {
  id: string
  beachId: string
  deviceId: string
  timestamp: string
  turbidityNTU: number
  temperatureC: number
  batteryPct: number
  flag: Flag
}

export interface LedgerEntry {
  id: string
  userId: string
  points: number
  reason: string
  refId: string
  createdAt: string
}

export interface CreateAlertInput {
  kind: AlertVM['kind']
  severity: AlertVM['severity']
  message: string
  beachId?: string | null
}

export type BookingResult =
  | { ok: true; booking: BookingVM }
  | { ok: false; code: 'CONFLICT' | 'NOT_FOUND'; message: string }

export type ScanResult =
  | { ok: true; booking: BookingVM }
  | { ok: false; code: 'NOT_FOUND' | 'CONFLICT'; message: string }

export type VerifyResult =
  | { ok: true; report: ReportVM }
  | { ok: false; code: 'NOT_FOUND' | 'CONFLICT'; message: string }

export type RedeemResult =
  | { ok: true; ledger: LedgerEntry; remaining: number }
  | { ok: false; code: 'CONFLICT' | 'UNPROCESSABLE'; message: string }

export interface ExportRow {
  timestamp: string
  beach: string
  flag: Flag
  ntu: number
  temperatureC: number
  batteryPct: number
  occupancy: number
}
