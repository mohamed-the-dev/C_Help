import { NextResponse } from 'next/server'
import { CreateBookingInputSchema } from '@/lib/contracts'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { apiError, handleRouteError, parseJson } from '@/lib/services/api'

export async function GET(request: Request) {
  try {
    const beachId = new URL(request.url).searchParams.get('beachId') ?? undefined
    const bookings = await getRepository(demoFlagFromUrl(request.url)).listBookings(beachId)
    return NextResponse.json({ bookings })
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  const parsed = await parseJson(request, CreateBookingInputSchema)
  if (!parsed.ok) return parsed.response

  try {
    const result = await getRepository(demoFlagFromUrl(request.url)).createBooking(parsed.data)
    if (!result.ok) {
      const code = result.code === 'CONFLICT' ? 'CONFLICT' : 'NOT_FOUND'
      return apiError(code, result.message)
    }
    return NextResponse.json({ booking: result.booking }, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
