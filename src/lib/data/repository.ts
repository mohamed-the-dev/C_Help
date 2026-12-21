import type {
  AlertVM,
  BookingVM,
  BuoyReadingInput,
  CreateBookingInput,
  CreateRatingInput,
  CreateReportInput,
  ImpactVM,
  RatingVM,
  ReportVM,
  RewardId,
} from '@/lib/contracts'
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

/**
 * The single boundary between business services and storage.
 * Both SupabaseRepository and LocalDemoRepository implement this.
 */
export interface DataRepository {
  listBeaches(): Promise<Beach[]>
  getBeach(id: string): Promise<Beach | null>

  listStates(): Promise<BeachState[]>
  getState(beachId: string): Promise<BeachState | null>
  ingest(reading: BuoyReadingInput): Promise<BeachState>
  listReadings(beachId?: string): Promise<Reading[]>

  createBooking(input: CreateBookingInput): Promise<BookingResult>
  listBookings(beachId?: string): Promise<BookingVM[]>
  getBooking(id: string): Promise<BookingVM | null>
  scanBooking(id: string): Promise<ScanResult>
  cleanBooking(id: string): Promise<ScanResult>

  createRating(input: CreateRatingInput): Promise<RatingVM>
  listRatings(): Promise<RatingVM[]>

  createReport(input: CreateReportInput): Promise<ReportVM>
  listReports(): Promise<ReportVM[]>
  verifyReport(id: string): Promise<VerifyResult>

  listAlerts(): Promise<AlertVM[]>
  createAlert(input: CreateAlertInput): Promise<AlertVM>
  resolveAlert(id: string): Promise<void>

  getPoints(userId: string): Promise<number>
  getLedger(userId: string): Promise<LedgerEntry[]>
  awardPoints(
    userId: string,
    points: number,
    reason: string,
    refId: string,
  ): Promise<void>
  redeem(userId: string, rewardId: RewardId): Promise<RedeemResult>

  impact(): Promise<ImpactVM>
  exportRows(): Promise<ExportRow[]>
  reset(): Promise<void>
}
