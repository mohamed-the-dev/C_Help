import { NextResponse } from 'next/server'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { handleRouteError } from '@/lib/services/api'

export async function GET(request: Request) {
  try {
    const impact = await getRepository(demoFlagFromUrl(request.url)).impact()
    return NextResponse.json({ impact })
  } catch (error) {
    return handleRouteError(error)
  }
}
