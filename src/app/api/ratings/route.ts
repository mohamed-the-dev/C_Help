import { NextResponse } from 'next/server'
import { CreateRatingInputSchema } from '@/lib/contracts'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { handleRouteError, parseJson } from '@/lib/services/api'

export async function GET(request: Request) {
  try {
    const ratings = await getRepository(demoFlagFromUrl(request.url)).listRatings()
    return NextResponse.json({ ratings })
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  const parsed = await parseJson(request, CreateRatingInputSchema)
  if (!parsed.ok) return parsed.response
  try {
    const rating = await getRepository(demoFlagFromUrl(request.url)).createRating(parsed.data)
    return NextResponse.json({ rating, pointsAwarded: 5 }, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
