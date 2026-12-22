'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import QRCode from 'qrcode'
import { Camera, Check, LoaderCircle, QrCode, ScanLine, Sparkles, Upload } from 'lucide-react'
import type { BeachVM, BookingVM } from '@/lib/contracts'
import { SPOTS_PER_BEACH } from '@/lib/data/seed'
import { apiFetch, cn, formatTime } from '@/lib/utils'

function spotsFor(beachId: string) {
  const spots: { code: string; type: 'ROW' | 'UMBRELLA' }[] = []
  for (let i = 1; i <= SPOTS_PER_BEACH.ROW; i++) {
    spots.push({ code: `${beachId}-R${i}`, type: 'ROW' })
  }
  for (let i = 1; i <= SPOTS_PER_BEACH.UMBRELLA; i++) {
    spots.push({ code: `${beachId}-U${i}`, type: 'UMBRELLA' })
  }
  return spots
}

type CleanupResult = {
  verified: boolean
  pointsAwarded: number
  booking: BookingVM
  ai: {
    cleaned: boolean
    confidence: number
    litterBefore: string
    litterAfter: string
    summary: string
    model: string
  }
}

async function fileToDataUrl(file: File): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read image'))
    reader.readAsDataURL(file)
  })
}

function PhotoSlot({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-ink">{label}</span>
      <span className="mt-1 block text-xs text-ink/55">{hint}</span>
      <div className="mt-2 overflow-hidden rounded border border-ink/12 bg-mist">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} className="h-40 w-full object-cover" />
        ) : (
          <div className="grid h-40 place-items-center gap-2 px-4 text-center text-ink/45">
            <Camera size={22} />
            <span className="text-xs">Add a clear photo of the same spot</span>
          </div>
        )}
      </div>
      <span className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/15 bg-white px-3 py-2 text-xs font-semibold text-ink/75 hover:border-lagoon">
        <Upload size={13} /> {value ? 'Replace photo' : 'Upload photo'}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            void fileToDataUrl(file).then(onChange)
          }}
        />
      </span>
    </label>
  )
}

export default function TicketsPage() {
  const { data } = useSWR<{ beaches: BeachVM[] }>('/api/beaches', apiFetch, {
    refreshInterval: 15000,
  })
  const [selectedBeach, setSelectedBeach] = useState('beach-01')
  const { data: bookingData, mutate } = useSWR<{ bookings: BookingVM[] }>(
    `/api/bookings?beachId=${selectedBeach}`,
    apiFetch,
    { refreshInterval: 10000 },
  )

  const [spotCode, setSpotCode] = useState('')
  const [visitorName, setVisitorName] = useState('')
  const [latest, setLatest] = useState<BookingVM | null>(null)
  const [qr, setQr] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [beforePhoto, setBeforePhoto] = useState('')
  const [afterPhoto, setAfterPhoto] = useState('')
  const [cleanup, setCleanup] = useState<CleanupResult | null>(null)
  const [checking, setChecking] = useState(false)

  const beaches = data?.beaches ?? []
  const spots = spotsFor(selectedBeach)
  const taken = new Set(
    (bookingData?.bookings ?? [])
      .filter((b) => b.status === 'ACTIVE')
      .map((b) => b.spotCode),
  )

  useEffect(() => {
    if (!latest) return
    let cancelled = false
    QRCode.toDataURL(latest.qrPayload, {
      width: 220,
      margin: 1,
      color: { dark: '#18312f', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQr(url)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [latest])

  async function book() {
    if (!spotCode || !visitorName.trim()) {
      setMessage('Choose a spot and enter your name.')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      const result = await apiFetch<{ booking: BookingVM }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          beachId: selectedBeach,
          spotCode,
          spotType: spots.find((s) => s.code === spotCode)?.type ?? 'ROW',
          visitorName: visitorName.trim(),
        }),
      })
      setLatest(result.booking)
      setQr('')
      setCleanup(null)
      setBeforePhoto('')
      setAfterPhoto('')
      setMessage('Spot reserved. Your QR ticket is ready.')
      void mutate()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Booking failed')
    } finally {
      setBusy(false)
    }
  }

  async function scan(id: string) {
    setBusy(true)
    try {
      const result = await apiFetch<{ booking: BookingVM }>(`/api/bookings/${id}/scan`, {
        method: 'POST',
      })
      setLatest(result.booking)
      setMessage('Ticket scanned. Occupancy updated.')
      void mutate()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Scan failed')
    } finally {
      setBusy(false)
    }
  }

  async function verifyCleanup() {
    if (!latest) return
    if (!beforePhoto || !afterPhoto) {
      setMessage('Add both a before photo and an after photo first.')
      return
    }
    setChecking(true)
    setMessage('')
    try {
      const result = await apiFetch<CleanupResult>('/api/cleanup-check', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: latest.id,
          beforeImage: beforePhoto,
          afterImage: afterPhoto,
        }),
      })
      setCleanup(result)
      setLatest(result.booking)
      setMessage(
        result.verified
          ? `Cleanup verified. +${result.pointsAwarded} points added.`
          : 'AI could not confirm the cleanup. Try clearer before/after photos of the same spot.',
      )
      void mutate()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Cleanup check failed')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8 max-w-3xl">
        <p className="text-sm font-semibold tracking-wide text-lagoon-dark">Reserve and check in</p>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          A spot, a ticket, and proof you left it clean.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink/65">
          Book a row or umbrella, scan the QR at the gate, then upload before and after photos.
          The cleanup check uses AI to compare both images before awarding points.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="card p-5 sm:p-6">
          <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
            <div>
              <label className="block text-sm font-semibold" htmlFor="beach">
                Beach
              </label>
              <select
                id="beach"
                value={selectedBeach}
                onChange={(e) => {
                  setSelectedBeach(e.target.value)
                  setSpotCode('')
                }}
                className="mt-2 w-full rounded border border-ink/15 bg-white px-3 py-2.5"
              >
                {beaches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <label className="mt-5 block text-sm font-semibold" htmlFor="visitor">
                Name on ticket
              </label>
              <input
                id="visitor"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Your name"
                className="mt-2 w-full rounded border border-ink/15 bg-white px-3 py-2.5"
              />

              <button
                type="button"
                disabled={busy}
                onClick={() => void book()}
                className="mt-5 w-full rounded bg-ocean px-5 py-3 text-sm font-bold text-white hover:bg-ocean-800 disabled:opacity-60"
              >
                Reserve spot
              </button>
            </div>

            <div>
              <div className="flex items-end justify-between gap-3">
                <p className="text-sm font-semibold">Available spots</p>
                <p className="text-xs text-ink/50">Taken spots are locked</p>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {spots.map((spot) => {
                  const isTaken = taken.has(spot.code)
                  return (
                    <button
                      key={spot.code}
                      type="button"
                      disabled={isTaken}
                      onClick={() => setSpotCode(spot.code)}
                      className={cn(
                        'rounded border px-2 py-3 text-center text-xs font-bold transition-colors',
                        isTaken
                          ? 'cursor-not-allowed border-ink/10 bg-mist text-ink/30 line-through'
                          : spotCode === spot.code
                            ? 'border-lagoon bg-lagoon/12 text-ocean-900'
                            : 'border-ink/15 bg-white text-ink/75 hover:border-lagoon hover:text-ocean',
                      )}
                    >
                      {spot.type === 'ROW' ? `Row ${spot.code.slice(-2)}` : `Umbrella ${spot.code.slice(-2)}`}
                    </button>
                  )
                })}
              </div>
              <div className="mt-5 rounded border border-sand-deep/60 bg-sand/35 px-4 py-3 text-sm text-ink/70">
                <span className="font-semibold text-ocean">Cleanup reward:</span> leave the spot cleaner than you found it, verify with before/after photos, and earn 15 points.
              </div>
            </div>
          </div>

          {message && <p className="mt-5 text-sm text-ink/70">{message}</p>}
        </section>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold">
              <QrCode size={18} /> Your ticket
            </h2>
            {latest ? (
              <div className="mt-4">
                <div className="flex items-start gap-4">
                  {qr ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qr} alt="Ticket QR code" className="h-36 w-36 rounded bg-white p-1" />
                  ) : (
                    <div className="grid h-36 w-36 place-items-center border border-dashed border-ink/20 text-sm text-ink/40">
                      Generating...
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{latest.visitorName}</p>
                    <p className="mt-1 text-sm text-ink/60">
                      {latest.spotType === 'ROW' ? 'Row' : 'Umbrella'} {latest.spotCode.slice(-2)} · {formatTime(latest.createdAt)}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-lagoon/10 px-2.5 py-1 text-xs font-semibold text-lagoon-dark">
                      <Check size={13} /> {latest.status}
                    </p>
                    <p className="mt-3 break-all text-[11px] text-ink/40">{latest.qrPayload}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy || latest.status === 'SCANNED'}
                  onClick={() => void scan(latest.id)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded bg-sand px-4 py-2.5 text-sm font-bold text-ocean disabled:opacity-50"
                >
                  <ScanLine size={15} /> Scan at gate
                </button>
              </div>
            ) : (
              <p className="mt-4 rounded bg-mist p-4 text-sm text-ink/55">
                Reserve a spot to get a scannable QR ticket.
              </p>
            )}
          </section>

          <section className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display flex items-center gap-2 text-lg font-bold">
                  <Sparkles size={18} className="text-lagoon-dark" /> Cleanup check
                </h2>
                <p className="mt-1 text-sm text-ink/60">
                  Upload before and after photos. AI compares them and awards points only when cleanup is visible.
                </p>
              </div>
              <span className="rounded-full bg-sand px-2.5 py-1 text-xs font-bold text-ocean">+15</span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <PhotoSlot label="Before" hint="The spot before cleanup." value={beforePhoto} onChange={setBeforePhoto} />
              <PhotoSlot label="After" hint="The same spot after cleanup." value={afterPhoto} onChange={setAfterPhoto} />
            </div>

            <button
              type="button"
              disabled={!latest || checking || latest?.cleaned}
              onClick={() => void verifyCleanup()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded bg-ocean px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {checking ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />}
              {latest?.cleaned ? 'Cleanup already verified' : checking ? 'Checking photos...' : 'Verify cleanup with AI'}
            </button>

            {!latest && (
              <p className="mt-3 text-xs text-ink/50">Reserve a spot first so the reward can be attached to your ticket.</p>
            )}

            {cleanup && (
              <div className={cn('mt-4 rounded border p-4', cleanup.verified ? 'border-lagoon/30 bg-lagoon/6' : 'border-coral/25 bg-[#fff7f4]')}>
                <p className="text-sm font-semibold text-ink">
                  {cleanup.verified ? 'Cleanup confirmed' : 'Not confirmed yet'}
                </p>
                <p className="mt-1 text-sm text-ink/70">{cleanup.ai.summary}</p>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div><dt className="text-ink/45">Confidence</dt><dd className="font-semibold text-ink">{cleanup.ai.confidence}%</dd></div>
                  <div><dt className="text-ink/45">Before</dt><dd className="font-semibold capitalize text-ink">{cleanup.ai.litterBefore}</dd></div>
                  <div><dt className="text-ink/45">After</dt><dd className="font-semibold capitalize text-ink">{cleanup.ai.litterAfter}</dd></div>
                </dl>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
