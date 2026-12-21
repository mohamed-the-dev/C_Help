import type {
  AlertVM,
  BuoyReadingInput,
  BookingVM,
  CreateBookingInput,
  CreateRatingInput,
  CreateReportInput,
  Flag,
  ImpactVM,
  RatingVM,
  ReportVM,
  RewardId,
} from '@/lib/contracts'
import { classifyFlag } from '@/lib/contracts/flags'
import { predictOccupancy } from '@/lib/contracts/prediction'
import { routeReport } from '@/lib/contracts/routing'
import { getSupabaseAdmin } from '@/lib/supabase/client'
import type { DataRepository } from './repository'
import { DEMO_USER_ID, REWARD_COSTS } from './seed'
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

/** Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY. */
export class SupabaseRepository implements DataRepository {
  private db = getSupabaseAdmin()

  private client() {
    if (!this.db) throw new Error('Supabase is not configured')
    return this.db
  }

  async listBeaches(): Promise<Beach[]> {
    const { data, error } = await this.client()
      .from('beaches')
      .select('id,name,latitude,longitude,family_friendly,shallow_water')
      .order('name')
    if (error) throw error
    return (data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      familyFriendly: r.family_friendly,
      shallowWater: r.shallow_water,
    }))
  }

  async getBeach(id: string): Promise<Beach | null> {
    const rows = await this.listBeaches()
    return rows.find((b) => b.id === id) ?? null
  }

  async listStates(): Promise<BeachState[]> {
    const { data, error } = await this.client().from('beach_state').select('*')
    if (error) throw error
    return (data ?? []).map(mapState)
  }

  async getState(beachId: string): Promise<BeachState | null> {
    const { data, error } = await this.client()
      .from('beach_state')
      .select('*')
      .eq('beach_id', beachId)
      .maybeSingle()
    if (error) throw error
    return data ? mapState(data) : null
  }

  async ingest(reading: BuoyReadingInput): Promise<BeachState> {
    const db = this.client()
    const flag = classifyFlag(reading.turbidityNTU, reading.flagOverride)
    const { error: readingError } = await db.from('readings').insert({
      beach_id: reading.beachId,
      device_id: reading.deviceId,
      timestamp: reading.timestamp.toISOString(),
      turbidity_ntu: reading.turbidityNTU,
      temperature_c: reading.temperatureC,
      battery_pct: reading.batteryPct,
      flag,
    })
    if (readingError) throw readingError

    const current = await this.getState(reading.beachId)
    const occupancy = current?.occupancy ?? 0
    const incoming = current?.incoming ?? 0
    const { data, error } = await db
      .from('beach_state')
      .upsert(
        {
          beach_id: reading.beachId,
          flag,
          turbidity_ntu: reading.turbidityNTU,
          temperature_c: reading.temperatureC,
          battery_pct: reading.batteryPct,
          occupancy,
          incoming,
          predicted_occupancy: predictOccupancy(occupancy, incoming),
          last_reading_at: reading.timestamp.toISOString(),
          flag_override: reading.flagOverride ?? null,
        },
        { onConflict: 'beach_id' },
      )
      .select()
      .single()
    if (error) throw error
    return mapState(data)
  }

  async listReadings(beachId?: string): Promise<Reading[]> {
    let query = this.client().from('readings').select('*').order('timestamp')
    if (beachId) query = query.eq('beach_id', beachId)
    const { data, error } = await query
    if (error) throw error
    return (data ?? []).map((r) => ({
      id: r.id,
      beachId: r.beach_id,
      deviceId: r.device_id,
      timestamp: r.timestamp,
      turbidityNTU: Number(r.turbidity_ntu),
      temperatureC: Number(r.temperature_c),
      batteryPct: Number(r.battery_pct),
      flag: r.flag as Flag,
    }))
  }

  async createBooking(input: CreateBookingInput): Promise<BookingResult> {
    const { data, error } = await this.client()
      .from('bookings')
      .insert({
        beach_id: input.beachId,
        spot_code: input.spotCode,
        spot_type: input.spotType,
        visitor_name: input.visitorName,
        status: 'ACTIVE',
      })
      .select()
      .single()
    if (error) {
      if (error.code === '23505') {
        return { ok: false, code: 'CONFLICT', message: 'This spot is already booked' }
      }
      throw error
    }
    await this.awardPoints(DEMO_USER_ID, 5, 'BOOKING', data.id)
    return { ok: true, booking: mapBooking(data) }
  }

  async listBookings(beachId?: string): Promise<BookingVM[]> {
    let query = this.client().from('bookings').select('*')
    if (beachId) query = query.eq('beach_id', beachId)
    const { data, error } = await query
    if (error) throw error
    return (data ?? []).map(mapBooking)
  }

  async getBooking(id: string): Promise<BookingVM | null> {
    const { data, error } = await this.client()
      .from('bookings')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error) throw error
    return data ? mapBooking(data) : null
  }

  async scanBooking(id: string): Promise<ScanResult> {
    const db = this.client()
    const booking = await this.getBooking(id)
    if (!booking) return { ok: false, code: 'NOT_FOUND', message: 'Ticket not found' }
    if (booking.status === 'SCANNED') return { ok: true, booking }
    if (booking.status === 'CANCELLED') {
      return { ok: false, code: 'CONFLICT', message: 'Ticket was cancelled' }
    }
    const { data, error } = await db
      .from('bookings')
      .update({ status: 'SCANNED', scanned_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'ACTIVE')
      .select()
      .maybeSingle()
    if (error) throw error
    if (!data) return { ok: false, code: 'CONFLICT', message: 'Ticket already scanned' }
    const state = await this.getState(booking.beachId)
    if (state) {
      await db
        .from('beach_state')
        .update({ occupancy: Math.min(100, state.occupancy + 1) })
        .eq('beach_id', booking.beachId)
    }
    return { ok: true, booking: mapBooking(data) }
  }

  async cleanBooking(id: string): Promise<ScanResult> {
    const db = this.client()
    const { data, error } = await db
      .from('bookings')
      .update({ cleaned: true })
      .eq('id', id)
      .eq('cleaned', false)
      .select()
      .maybeSingle()
    if (error) throw error
    if (!data) {
      const existing = await this.getBooking(id)
      return existing
        ? { ok: true, booking: existing }
        : { ok: false, code: 'NOT_FOUND', message: 'Ticket not found' }
    }
    await this.awardPoints(DEMO_USER_ID, 15, 'CLEAN_LEFT', id)
    return { ok: true, booking: mapBooking(data) }
  }

  async createRating(input: CreateRatingInput): Promise<RatingVM> {
    const { data, error } = await this.client()
      .from('ratings')
      .insert({
        beach_id: input.beachId,
        cleanliness: input.cleanliness,
        safety: input.safety,
        data_accuracy: input.dataAccuracy,
      })
      .select()
      .single()
    if (error) throw error
    await this.awardPoints(DEMO_USER_ID, 5, 'RATING', data.id)
    if (input.dataAccuracy <= 3) {
      await this.createAlert({
        kind: 'CALIBRATION',
        severity: 'WARN',
        message: `Low data-accuracy rating (${input.dataAccuracy}/5) — buoy needs calibration`,
        beachId: input.beachId,
      })
    }
    return mapRating(data)
  }

  async listRatings(): Promise<RatingVM[]> {
    const { data, error } = await this.client().from('ratings').select('*')
    if (error) throw error
    return (data ?? []).map(mapRating)
  }

  async createReport(input: CreateReportInput): Promise<ReportVM> {
    const { data, error } = await this.client()
      .from('reports')
      .insert({
        beach_id: input.beachId,
        category: input.category,
        note: input.note,
        latitude: input.latitude,
        longitude: input.longitude,
        photo_url: input.photoUrl ?? null,
        authority: routeReport(input.category),
        status: 'OPEN',
      })
      .select()
      .single()
    if (error) throw error
    return mapReport(data)
  }

  async listReports(): Promise<ReportVM[]> {
    const { data, error } = await this.client().from('reports').select('*')
    if (error) throw error
    return (data ?? []).map(mapReport)
  }

  async verifyReport(id: string): Promise<VerifyResult> {
    const db = this.client()
    const { data, error } = await db
      .from('reports')
      .update({ status: 'VERIFIED', verified_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'OPEN')
      .select()
      .maybeSingle()
    if (error) throw error
    if (data) {
      await this.awardPoints(DEMO_USER_ID, 50, 'VERIFIED_REPORT', id)
      return { ok: true, report: mapReport(data) }
    }
    const existing = (await this.listReports()).find((r) => r.id === id)
    return existing
      ? { ok: true, report: existing }
      : { ok: false, code: 'NOT_FOUND', message: 'Report not found' }
  }

  async listAlerts(): Promise<AlertVM[]> {
    const { data, error } = await this.client()
      .from('alerts')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map(mapAlert)
  }

  async createAlert(input: CreateAlertInput): Promise<AlertVM> {
    const { data, error } = await this.client()
      .from('alerts')
      .insert({
        kind: input.kind,
        severity: input.severity,
        message: input.message,
        beach_id: input.beachId ?? null,
        status: 'OPEN',
      })
      .select()
      .single()
    if (error) throw error
    return mapAlert(data)
  }

  async resolveAlert(id: string): Promise<void> {
    await this.client()
      .from('alerts')
      .update({ status: 'RESOLVED' })
      .eq('id', id)
  }

  async getPoints(userId: string): Promise<number> {
    const ledger = await this.getLedger(userId)
    return ledger.reduce((sum, e) => sum + e.points, 0)
  }

  async getLedger(userId: string): Promise<LedgerEntry[]> {
    const { data, error } = await this.client()
      .from('point_ledger')
      .select('*')
      .eq('user_id', userId)
    if (error) throw error
    return (data ?? []).map((r) => ({
      id: r.id,
      userId: r.user_id,
      points: r.points,
      reason: r.reason,
      refId: r.ref_id,
      createdAt: r.created_at,
    }))
  }

  async awardPoints(
    userId: string,
    points: number,
    reason: string,
    refId: string,
  ): Promise<void> {
    const { error } = await this.client().from('point_ledger').upsert(
      { user_id: userId, points, reason, ref_id: refId },
      { onConflict: 'user_id,reason,ref_id', ignoreDuplicates: true },
    )
    if (error) throw error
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
      ledger: {
        id: refId,
        userId,
        points: -cost,
        reason: 'REDEEM',
        refId,
        createdAt: new Date().toISOString(),
      },
      remaining: balance - cost,
    }
  }

  async impact(): Promise<ImpactVM> {
    const [bookings, reports, points] = await Promise.all([
      this.listBookings(),
      this.listReports(),
      this.getPoints(DEMO_USER_ID),
    ])
    const verified = reports.filter((r) => r.status === 'VERIFIED').length
    return {
      bookings: bookings.length,
      paperSavedSheets: bookings.length * 2,
      co2SavedKg: Math.round(bookings.length * 0.42 * 100) / 100,
      verifiedReports: verified,
      hotspotsResolved: verified,
      pointsTotal: points,
    }
  }

  async exportRows(): Promise<ExportRow[]> {
    const [readings, beaches] = await Promise.all([this.listReadings(), this.listBeaches()])
    const states = await this.listStates()
    const names = new Map(beaches.map((b) => [b.id, b.name]))
    const stateMap = new Map(states.map((s) => [s.beachId, s]))
    return readings.map((r) => ({
      timestamp: r.timestamp,
      beach: names.get(r.beachId) ?? r.beachId,
      flag: r.flag,
      ntu: r.turbidityNTU,
      temperatureC: r.temperatureC,
      batteryPct: r.batteryPct,
      occupancy: stateMap.get(r.beachId)?.occupancy ?? 0,
    }))
  }

  async reset(): Promise<void> {
    // No-op in cloud mode: demo reset is local-only by design.
  }
}

/* Row mappers -------------------------------------------------------- */

function mapState(r: Record<string, unknown>): BeachState {
  return {
    beachId: r.beach_id as string,
    flag: r.flag as Flag,
    turbidityNTU: Number(r.turbidity_ntu),
    temperatureC: Number(r.temperature_c),
    batteryPct: Number(r.battery_pct),
    occupancy: Number(r.occupancy),
    incoming: Number(r.incoming),
    predictedOccupancy: Number(r.predicted_occupancy),
    lastReadingAt: (r.last_reading_at as string | null) ?? null,
    flagOverride: (r.flag_override as BeachState['flagOverride']) ?? null,
  }
}

function mapBooking(r: Record<string, unknown>): BookingVM {
  const id = r.id as string
  return {
    id,
    beachId: r.beach_id as string,
    spotCode: r.spot_code as string,
    spotType: r.spot_type as BookingVM['spotType'],
    status: r.status as BookingVM['status'],
    visitorName: r.visitor_name as string,
    createdAt: r.created_at as string,
    scannedAt: (r.scanned_at as string | null) ?? null,
    cleaned: Boolean(r.cleaned),
    qrPayload: (r.qr_payload as string) ?? `CHELP:${id}:${r.beach_id}:${r.spot_code}`,
  }
}

function mapRating(r: Record<string, unknown>): RatingVM {
  return {
    id: r.id as string,
    beachId: r.beach_id as string,
    cleanliness: Number(r.cleanliness),
    safety: Number(r.safety),
    dataAccuracy: Number(r.data_accuracy),
    createdAt: r.created_at as string,
  }
}

function mapReport(r: Record<string, unknown>): ReportVM {
  return {
    id: r.id as string,
    beachId: r.beach_id as string,
    category: r.category as ReportVM['category'],
    note: (r.note as string) ?? '',
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
    photoUrl: (r.photo_url as string | null) ?? null,
    authority: (r.authority as string) ?? '',
    status: r.status as ReportVM['status'],
    createdAt: r.created_at as string,
    verifiedAt: (r.verified_at as string | null) ?? null,
  }
}

function mapAlert(r: Record<string, unknown>): AlertVM {
  return {
    id: r.id as string,
    kind: r.kind as AlertVM['kind'],
    severity: r.severity as AlertVM['severity'],
    message: r.message as string,
    beachId: (r.beach_id as string | null) ?? null,
    status: r.status as AlertVM['status'],
    createdAt: r.created_at as string,
  }
}
