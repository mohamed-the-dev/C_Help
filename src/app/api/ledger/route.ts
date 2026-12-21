import { NextResponse } from 'next/server'
import { DEMO_USER_ID } from '@/lib/data/seed'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { handleRouteError } from '@/lib/services/api'

export async function GET(request: Request) {
  try {
    const ledger = await getRepository(demoFlagFromUrl(request.url)).getLedger(DEMO_USER_ID)
    return NextResponse.json({ ledger })
  } catch (error) {
    return handleRouteError(error)
  }
}
