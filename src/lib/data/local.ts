import {
  type AlertVM,
  type BuoyReadingInput,
  type CreateBookingInput,
  type CreateRatingInput,
  type CreateReportInput,
  type ImpactVM,
  type RewardId,
} from '@/lib/contracts'
import { classifyFlag } from '@/lib/contracts/flags'
import { predictOccupancy } from '@/lib/contracts/prediction'
import { routeReport } from '@/lib/contracts/routing'
import type { DataRepository } from './repository'
import { DEMO_USER_ID, REWARD_COSTS, SEED_BEACHES } from './seed'
import type {
  Beach,
  BeachState,
  BookingResult,
  CreateAlertInput,
  ExportRow,
  LedgerEntry,
  Reading,
  RedeemResult,
  ScanResult,
  VerifyResult,
} from './types'

interface Store {
  beaches: Beach[]
  states: Map<string, BeachState>
  readings: Reading[]
  bookings: Map<string, import('@/lib/contracts').BookingVM>
  ratings: import('@/lib/contracts').RatingVM[]
  reports: import('@/lib/contracts').ReportVM[]
  alerts: AlertVM[]
  ledger: LedgerEntry[]
  seq: number
}

const DEMO_SEED: Record<string, { ntu: number; temp: number; battery: number; occupancy: number; incoming: number }> = {
  'beach-01': { ntu: 18, temp: 26, battery: 92, occupancy: 28, incoming: 6 },
  'beach-02': { ntu: 24, temp: 27, battery: 88, occupancy: 44, incoming: 9 },
  'beach-03': { ntu: 46, temp: 27, battery: 84, occupancy: 61, incoming: 14 },
  'beach-04': { ntu: 14, temp: 26, battery: 95, occupancy: 35, incoming: 7 },
  'beach-05': { ntu: 38, temp: 28, battery: 79, occupancy: 52, incoming: 11 },
  'beach-06': { ntu: 72, temp: 29, battery: 73, occupancy: 67, incoming: 8 },
  'beach-07': { ntu: 22, temp: 27, battery: 90, occupancy: 58, incoming: 16 },
  'beach-08': { ntu: 12, temp: 26, battery: 96, occupancy: 24, incoming: 4 },
  'beach-09': { ntu: 55, temp: 28, battery: 81, occupancy: 49, incoming: 10 },
  'beach-10': { ntu: 29, temp: 27, battery: 87, occupancy: 39, incoming: 8 },
  'beach-11': { ntu: 83, temp: 29, battery: 68, occupancy: 33, incoming: 5 },
  'beach-12': { ntu: 41, temp: 28, battery: 76, occupancy: 47, incoming: 12 },
}

function freshStore(): Store {
  const states = new Map<string, BeachState>()
  for (const beach of SEED_BEACHES) {
    const seed = DEMO_SEED[beach.id] ?? { ntu: 20, temp: 26, battery: 85, occupancy: 30, incoming: 5 }
    states.set(beach.id, {
      beachId: beach.id,
      flag: classifyFlag(seed.ntu),
      turbidityNTU: seed.ntu,
      temperatureC: seed.temp,
      batteryPct: seed.battery,
      occupancy: seed.occupancy,
      incoming: seed.incoming,
      predictedOccupancy: 0,
      lastReadingAt: new Date(Date.now() - (Number(beach.id.slice(-2)) % 6) * 90_000).toISOString(),
      flagOverride: null,
    })
  }
  // Seed predicted values once.
  for (const state of states.values()) {
    state.predictedOccupancy = predictOccupancy(state.occupancy, state.incoming)
  }

  return {
    beaches: SEED_BEACHES.map((b) => ({ ...b })),
    states,
    readings: [],
    bookings: new Map(),
    ratings: [],
    reports: [],
    alerts: [],
    ledger: [],
    seq: 0,
  }
}

// Survives dev-server hot reloads and is shared across route handlers.
const globalStore = globalThis as unknown as { __chelpStore?: Store }
function store(): Store {
  if (!globalStore.__chelpStore) globalStore.__chelpStore = freshStore()
  return globalStore.__chelpStore
}

function nextId(store: Store, prefix: string) {
  store.seq += 1
  return `${prefix}-${Date.now().toString(36)}-${store.seq.toString(36)}`
}

/**
 * In-memory implementation used when Supabase is not configured and
 * for the offline demo toggle. Same interface, same business rules.
 */
export class LocalDemoRepository implements DataRepository {
  async listBeaches(): Promise<Beach[]> {
    return store().beaches.map((b) => ({ ...b }))
  }

  async getBeach(id: string): Promise<Beach | null> {
    return store().beaches.find((b) => b.id === id) ?? null
  }

  async listStates(): Promise<BeachState[]> {
    return Array.from(store().states.values()).map((s) => ({ ...s }))
  }

  async getState(beachId: string): Promise<BeachState | null> {
    const s = store().states.get(beachId)
    return s ? { ...s } : null
  }

  async ingest(reading: BuoyReadingInput): Promise<BeachState> {
    const db = store()
    const flag = classifyFlag(reading.turbidityNTU, reading.flagOverride)
    const readingRow: Reading = {
      id: nextId(db, 'rd'),
      beachId: reading.beachId,
      deviceId: reading.deviceId,
      timestamp: reading.timestamp.toISOString(),
      turbidityNTU: reading.turbidityNTU,
      temperatureC: reading.temperatureC,
      batteryPct: reading.batteryPct,
      flag,
    }
    db.readings.push(readingRow)

    const current = db.states.get(reading.beachId)
    const next: BeachState = {
      beachId: reading.beachId,
      flag,
      turbidityNTU: reading.turbidityNTU,
      temperatureC: reading.temperatureC,
      batteryPct: reading.batteryPct,
      occupancy: current?.occupancy ?? 0,
      incoming: current?.incoming ?? 0,
      predictedOccupancy: predictOccupancy(
        current?.occupancy ?? 0,
        current?.incoming ?? 0,
      ),
      lastReadingAt: reading.timestamp.toISOString(),
      flagOverride: reading.flagOverride ?? null,
    }
    db.states.set(reading.beachId, next)
    return { ...next }
  }

  async listReadings(beachId?: string): Promise<Reading[]> {
    const rows = store().readings
    return (beachId ? rows.filter((r) => r.beachId === beachId) : rows).map((r) => ({ ...r }))
  }

  async createBooking(input: CreateBookingInput): Promise<BookingResult> {
    const db = store()
    if (!(await this.getBeach(input.beachId))) {
      return { ok: false, code: 'NOT_FOUND', message: 'Beach not found' }
    }
    for (const b of db.bookings.values()) {
      if (
        b.beachId === input.beachId &&
        b.spotCode === input.spotCode &&
        b.status === 'ACTIVE'
      ) {
        return { ok: false, code: 'CONFLICT', message: 'This spot is already booked' }
      }
    }
    const id = nextId(db, 'bk')
    const booking = {
      id,
      beachId: input.beachId,
      spotCode: input.spotCode,
      spotType: input.spotType,
      status: 'ACTIVE' as const,
      visitorName: input.visitorName,
      createdAt: new Date().toISOString(),
      scannedAt: null,
      cleaned: false,
      qrPayload: `CHELP:${id}:${input.beachId}:${input.spotCode}`,
    }
    db.bookings.set(id, booking)
    await this.awardPoints(DEMO_USER_ID, 5, 'BOOKING', id)
    return { ok: true, booking }
  }

  async listBookings(beachId?: string): Promise<import('@/lib/contracts').BookingVM[]> {
    const rows = Array.from(store().bookings.values())
    return (beachId ? rows.filter((b) => b.beachId === beachId) : rows).map((b) => ({ ...b }))
  }

  async getBooking(id: string) {
    const b = store().bookings.get(id)
    return b ? { ...b } : null
  }

  async scanBooking(id: string): Promise<ScanResult> {
    const db = store()
    const booking = db.bookings.get(id)
    if (!booking) return { ok: false, code: 'NOT_FOUND', message: 'Ticket not found' }
    if (booking.status === 'SCANNED') {
      return { ok: true, booking: { ...booking } } // idempotent
    }
    if (booking.status === 'CANCELLED') {
      return { ok: false, code: 'CONFLICT', message: 'Ticket was cancelled' }
    }
    booking.status = 'SCANNED'
    booking.scannedAt = new Date().toISOString()
    const state = db.states.get(booking.beachId)
    if (state) state.occupancy = Math.min(100, state.occupancy + 1)
    return { ok: true, booking: { ...booking } }
  }

  async cleanBooking(id: string): Promise<ScanResult> {
    const db = store()
    const booking = db.bookings.get(id)
    if (!booking) return { ok: false, code: 'NOT_FOUND', message: 'Ticket not found' }
    if (booking.cleaned) return { ok: true, booking: { ...booking } } // idempotent
    booking.cleaned = true
    await this.awardPoints(DEMO_USER_ID, 15, 'CLEAN_LEFT', id)
    return { ok: true, booking: { ...booking } }
  }

  async createRating(input: CreateRatingInput) {
    const db = store()
    const rating = {
      id: nextId(db, 'rt'),
      beachId: input.beachId,
      cleanliness: input.cleanliness,
      safety: input.safety,
      dataAccuracy: input.dataAccuracy,
      createdAt: new Date().toISOString(),
    }
    db.ratings.push(rating)
    await this.awardPoints(DEMO_USER_ID, 5, 'RATING', rating.id)
    if (input.dataAccuracy <= 3) {
      await this.createAlert({
        kind: 'CALIBRATION',
        severity: 'WARN',
        message: `Low data-accuracy rating (${input.dataAccuracy}/5) — buoy at ${input.beachId} may need calibration`,
        beachId: input.beachId,
      })
    }
    return { ...rating }
  }

  async listRatings() {
    return store().ratings.map((r) => ({ ...r }))
  }

  async createReport(input: CreateReportInput) {
    const db = store()
    const report = {
      id: nextId(db, 'rp'),
      beachId: input.beachId,
      category: input.category,
      note: input.note,
      latitude: input.latitude,
      longitude: input.longitude,
      photoUrl: input.photoUrl ?? null,
      authority: routeReport(input.category),
      status: 'OPEN' as const,
      createdAt: new Date().toISOString(),
      verifiedAt: null,
    }
    db.reports.push(report)
    return { ...report }
  }

  async listReports() {
    return store().reports.map((r) => ({ ...r }))
  }

  async verifyReport(id: string): Promise<VerifyResult> {
    const db = store()
    const report = db.reports.find((r) => r.id === id)
    if (!report) return { ok: false, code: 'NOT_FOUND', message: 'Report not found' }
    if (report.status === 'VERIFIED') return { ok: true, report: { ...report } }
    report.status = 'VERIFIED'
    report.verifiedAt = new Date().toISOString()
    await this.awardPoints(DEMO_USER_ID, 50, 'VERIFIED_REPORT', report.id)
    return { ok: true, report: { ...report } }
  }

  async listAlerts(): Promise<AlertVM[]> {
    return store().alerts.map((a) => ({ ...a }))
  }

  async createAlert(input: CreateAlertInput): Promise<AlertVM> {
    const db = store()
    const alert: AlertVM = {
      id: nextId(db, 'al'),
      kind: input.kind,
      severity: input.severity,
      message: input.message,
      beachId: input.beachId ?? null,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    }
    db.alerts.push(alert)
    return { ...alert }
  }

  async resolveAlert(id: string): Promise<void> {
    const alert = store().alerts.find((a) => a.id === id)
    if (alert) alert.status = 'RESOLVED'
  }

  async getPoints(userId: string): Promise<number> {
    return store().ledger
      .filter((e) => e.userId === userId)
      .reduce((sum, e) => sum + e.points, 0)
  }

  async getLedger(userId: string): Promise<LedgerEntry[]> {
    return store().ledger.filter((e) => e.userId === userId).map((e) => ({ ...e }))
  }

  async awardPoints(
    userId: string,
    points: number,
    reason: string,
    refId: string,
  ): Promise<void> {
    const db = store()
    const exists = db.ledger.some(
      (e) => e.userId === userId && e.reason === reason && e.refId === refId,
    )
    if (exists) return
    db.ledger.push({
      id: nextId(db, 'pt'),
      userId,
      points,
      reason,
      refId,
      createdAt: new Date().toISOString(),
    })
  }

  async redeem(userId: string, rewardId: RewardId): Promise<RedeemResult> {
    const cost = REWARD_COSTS[rewardId]
    const balance = await this.getPoints(userId)
    if (balance < cost) {
      return { ok: false, code: 'CONFLICT', message: `Need ${cost} points, have ${balance}` }
    }
    const refId = `${rewardId}-${Date.now().toString(36)}`
    await this.awardPoints(userId, -cost, 'REDEEM', refId)
    return {
      ok: true,
      ledger: { id: refId, userId, points: -cost, reason: 'REDEEM', refId, createdAt: new Date().toISOString() },
      remaining: balance - cost,
    }
  }

  async impact(): Promise<ImpactVM> {
    const db = store()
    const bookings = db.bookings.size
    const verified = db.reports.filter((r) => r.status === 'VERIFIED').length
    return {
      bookings,
      paperSavedSheets: bookings * 2,
      co2SavedKg: Math.round(bookings * 0.42 * 100) / 100,
      verifiedReports: verified,
      hotspotsResolved: verified,
      pointsTotal: await this.getPoints(DEMO_USER_ID),
    }
  }

  async exportRows(): Promise<ExportRow[]> {
    const db = store()
    const beaches = new Map(db.beaches.map((b) => [b.id, b.name]))
    return db.readings.map((r) => ({
      timestamp: r.timestamp,
      beach: beaches.get(r.beachId) ?? r.beachId,
      flag: r.flag,
      ntu: r.turbidityNTU,
      temperatureC: r.temperatureC,
      batteryPct: r.batteryPct,
      occupancy: db.states.get(r.beachId)?.occupancy ?? 0,
    }))
  }

  async reset(): Promise<void> {
    globalStore.__chelpStore = freshStore()
  }
}
