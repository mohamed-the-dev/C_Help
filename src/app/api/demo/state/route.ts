import { NextResponse } from 'next/server'
import { demoFlagFromUrl, getRepository, isDemoMode } from '@/lib/data'
import { handleRouteError } from '@/lib/services/api'

/** Snapshot of the whole local store — used by the offline PWA fallback. */
export async function GET(request: Request) {
  try {
    const repo = getRepository(demoFlagFromUrl(request.url))
    const [beaches, states, alerts, bookings, reports, ratings, impact] = await Promise.all([
      repo.listBeaches(),
      repo.listStates(),
      repo.listAlerts(),
      repo.listBookings(),
      repo.listReports(),
      repo.listRatings(),
      repo.impact(),
    ])
    return NextResponse.json({
      mode: isDemoMode(demoFlagFromUrl(request.url)) ? 'demo' : 'cloud',
      beaches,
      states,
      alerts,
      bookings,
      reports,
      ratings,
      impact,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function DELETE(request: Request) {
  try {
    await getRepository(demoFlagFromUrl(request.url)).reset()
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
