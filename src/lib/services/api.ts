import { NextResponse } from 'next/server'
import { z } from 'zod'
import { ApiErrorSchema, type ApiErrorCode } from '@/lib/contracts'

const STATUS: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  INTERNAL: 500,
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  details?: unknown,
) {
  const body = ApiErrorSchema.parse({ error: { code, message, details } })
  return NextResponse.json(body, { status: STATUS[code] })
}

export async function parseJson<T extends z.ZodType>(
  request: Request,
  schema: T,
  normalize?: (raw: Record<string, unknown>) => unknown,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: NextResponse }> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return { ok: false, response: apiError('BAD_REQUEST', 'Invalid JSON body') }
  }
  if (normalize && raw && typeof raw === 'object' && !Array.isArray(raw)) {
    raw = normalize(raw as Record<string, unknown>)
  }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      response: apiError('UNPROCESSABLE', 'Validation failed', parsed.error.flatten()),
    }
  }
  return { ok: true, data: parsed.data }
}

/** Standard catch for route handlers so the error envelope is identical everywhere. */
export function handleRouteError(error: unknown) {
  // Next.js intentionally throws during static generation to bail out to
  // request-time rendering when a handler reads request.url.
  const digest = (error as { digest?: string } | null)?.digest
  if (digest === 'NEXT_PRERENDER_INTERRUPTED') throw error
  console.error('[api]', error)
  return apiError('INTERNAL', 'Unexpected server error')
}

export function requireDeviceKey(request: Request) {
  const expected = process.env.BUOY_DEVICE_KEY
  if (!expected) return true // open in local demo mode
  return request.headers.get('x-device-key') === expected
}
