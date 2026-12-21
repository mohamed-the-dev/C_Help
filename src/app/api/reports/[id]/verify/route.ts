import { NextResponse } from 'next/server'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { apiError, handleRouteError } from '@/lib/services/api'

export async function POST(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params
  try {
    const result = await getRepository(demoFlagFromUrl(request.url)).verifyReport(id)
    if (!result.ok) {
      return apiError(result.code === 'CONFLICT' ? 'CONFLICT' : 'NOT_FOUND', result.message)
    }
    return NextResponse.json({ report: result.report, pointsAwarded: 50 })
  } catch (error) {
    return handleRouteError(error)
  }
}
