import { NextResponse } from 'next/server'
import type { BeachVM } from '@/lib/contracts'
import { demoFlagFromUrl, getRepository, isDemoMode } from '@/lib/data'
import { handleRouteError } from '@/lib/services/api'

export async function GET(request: Request) {
  try {
    const demo = demoFlagFromUrl(request.url)
    const repo = getRepository(demo)
    const [beaches, states] = await Promise.all([repo.listBeaches(), repo.listStates()])
    const stateMap = new Map(states.map((s) => [s.beachId, s]))

    const vms: BeachVM[] = beaches.map((b) => {
      const s = stateMap.get(b.id)
      return {
        id: b.id,
        name: b.name,
        latitude: b.latitude,
        longitude: b.longitude,
        familyFriendly: b.familyFriendly,
        shallowWater: b.shallowWater,
        flag: s?.flag ?? 'GREEN',
        turbidityNTU: s?.turbidityNTU ?? 0,
        temperatureC: s?.temperatureC ?? 0,
        batteryPct: s?.batteryPct ?? 0,
        occupancy: s?.occupancy ?? 0,
        incoming: s?.incoming ?? 0,
        predictedOccupancy: s?.predictedOccupancy ?? 0,
        lastReadingAt: s?.lastReadingAt ?? null,
      }
    })

    return NextResponse.json({ beaches: vms, demo: isDemoMode(demo) })
  } catch (error) {
    return handleRouteError(error)
  }
}
