import { z } from 'zod'

export const CleanupCheckInputSchema = z.object({
  beforeImage: z.string().min(20),
  afterImage: z.string().min(20),
  bookingId: z.string().optional(),
  note: z.string().max(300).optional(),
})

export type CleanupCheckInput = z.infer<typeof CleanupCheckInputSchema>

export type CleanupCheckResult = {
  cleaned: boolean
  confidence: number
  litterBefore: 'none' | 'low' | 'medium' | 'high' | 'unknown'
  litterAfter: 'none' | 'low' | 'medium' | 'high' | 'unknown'
  summary: string
  model: string
}

function parseDataUrl(input: string): { mimeType: string; data: string } {
  const match = input.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
  if (!match) {
    // Allow raw base64 jpeg as a fallback.
    return { mimeType: 'image/jpeg', data: input }
  }
  return { mimeType: match[1], data: match[2] }
}

function clampConfidence(value: unknown) {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(100, Math.round(n)))
}

function asLevel(value: unknown): CleanupCheckResult['litterBefore'] {
  return value === 'none' || value === 'low' || value === 'medium' || value === 'high'
    ? value
    : 'unknown'
}

export async function checkCleanupWithGemini(
  input: CleanupCheckInput,
): Promise<CleanupCheckResult> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured')
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash'
  const before = parseDataUrl(input.beforeImage)
  const after = parseDataUrl(input.afterImage)

  const prompt = [
    'You verify beach cleanup photos for a rewards program.',
    'Compare the BEFORE and AFTER images of the same spot.',
    'Decide if visible litter/waste was actually removed or the area is clearly cleaner.',
    'Be strict: if images are unclear, unrelated, identical, or do not show cleanup, mark cleaned false.',
    'Return ONLY JSON with this exact shape:',
    '{"cleaned":boolean,"confidence":number,"litterBefore":"none|low|medium|high|unknown","litterAfter":"none|low|medium|high|unknown","summary":"short reason"}',
  ].join(' ')

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { text: 'BEFORE image:' },
              { inline_data: { mime_type: before.mimeType, data: before.data } },
              { text: 'AFTER image:' },
              { inline_data: { mime_type: after.mimeType, data: after.data } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    },
  )

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`Gemini request failed (${response.status}): ${text.slice(0, 180)}`)
  }

  const json = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(text) as Record<string, unknown>
  } catch {
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('Gemini returned an unreadable result')
    parsed = JSON.parse(match[0]) as Record<string, unknown>
  }

  const confidence = clampConfidence(parsed.confidence)
  const cleaned = Boolean(parsed.cleaned) && confidence >= 60

  return {
    cleaned,
    confidence,
    litterBefore: asLevel(parsed.litterBefore),
    litterAfter: asLevel(parsed.litterAfter),
    summary:
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim().slice(0, 240)
        : cleaned
          ? 'Cleanup detected.'
          : 'Cleanup could not be confirmed.',
    model,
  }
}
