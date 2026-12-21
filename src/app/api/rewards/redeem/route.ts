import { NextResponse } from 'next/server'
import { z } from 'zod'
import { RewardIdSchema } from '@/lib/contracts'
import { DEMO_USER_ID } from '@/lib/data/seed'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { apiError, handleRouteError, parseJson } from '@/lib/services/api'

const RedeemInput = z.object({ rewardId: RewardIdSchema })

export async function POST(request: Request) {
  const parsed = await parseJson(request, RedeemInput)
  if (!parsed.ok) return parsed.response
  try {
    const result = await getRepository(demoFlagFromUrl(request.url)).redeem(
      DEMO_USER_ID,
      parsed.data.rewardId,
    )
    if (!result.ok) {
      return apiError(result.code === 'CONFLICT' ? 'CONFLICT' : 'UNPROCESSABLE', result.message)
    }
    return NextResponse.json({ ledger: result.ledger, remainingPoints: result.remaining })
  } catch (error) {
    return handleRouteError(error)
  }
}
