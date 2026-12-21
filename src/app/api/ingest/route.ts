import { NextResponse } from 'next/server'
import { BuoyReadingInputSchema, normalizeBuoyReading } from '@/lib/contracts'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import {
  apiError,
  handleRouteError,
  parseJson,
  requireDeviceKey,
} from '@/lib/services/api'

export async function POST(request: Request) {
  if (!requireDeviceKey(request)) {
    return apiError('UNAUTHORIZED', 'Invalid buoy device key')
  }

  // Accept the original hardware JSON field names unchanged.
  const parsed = await parseJson(
    request,
    BuoyReadingInputSchema,
    normalizeBuoyReading,
  )
  if (!parsed.ok) return parsed.response

  try {
    const state = await getRepository(demoFlagFromUrl(request.url)).ingest(parsed.data)
    return NextResponse.json({ state })
  } catch (error) {
    return handleRouteError(error)
  }
}
