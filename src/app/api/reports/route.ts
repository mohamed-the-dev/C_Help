import { NextResponse } from 'next/server'
import { CreateReportInputSchema } from '@/lib/contracts'
import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { handleRouteError, parseJson } from '@/lib/services/api'

export async function GET(request: Request) {
  try {
    const reports = await getRepository(demoFlagFromUrl(request.url)).listReports()
    return NextResponse.json({ reports })
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  const parsed = await parseJson(request, CreateReportInputSchema)
  if (!parsed.ok) return parsed.response
  try {
    const report = await getRepository(demoFlagFromUrl(request.url)).createReport(parsed.data)
    return NextResponse.json({ report }, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
