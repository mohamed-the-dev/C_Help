import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CleanupCheckInputSchema, checkCleanupWithGemini } from '@/lib/ai/cleanup'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { apiError, handleRouteError, parseJson } from '@/lib/services/api'

const Input = CleanupCheckInputSchema.extend({
  bookingId: z.string().min(1),
})

export async function POST(request: Request) {
  const parsed = await parseJson(request, Input)
  if (!parsed.ok) return parsed.response

  try {
    let ai
    try {
      ai = await checkCleanupWithGemini(parsed.data)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI check failed'
      if (message.includes('GEMINI_API_KEY is not configured')) {
        return apiError(
          'UNPROCESSABLE',
          'Cleanup AI is not configured. Add GEMINI_API_KEY on the server to verify before/after photos.',
        )
      }
      return apiError('INTERNAL', 'Could not verify cleanup photos', { reason: message })
    }

    const repo = getRepository(demoFlagFromUrl(request.url))
    let booking = null
    let pointsAwarded = 0

    if (ai.cleaned) {
      const result = await repo.cleanBooking(parsed.data.bookingId)
      if (!result.ok) {
        return apiError(result.code === 'CONFLICT' ? 'CONFLICT' : 'NOT_FOUND', result.message)
      }
      booking = result.booking
      pointsAwarded = 15
    } else {
      booking = await repo.getBooking(parsed.data.bookingId)
      if (!booking) return apiError('NOT_FOUND', 'Ticket not found')
    }

    return NextResponse.json({
      ok: true,
      verified: ai.cleaned,
      pointsAwarded,
      booking,
      ai,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
