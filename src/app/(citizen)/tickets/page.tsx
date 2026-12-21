'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import QRCode from 'qrcode'
import { Check, QrCode, ScanLine, Sparkles } from 'lucide-react'
import type { BeachVM, BookingVM } from '@/lib/contracts'
import { SPOTS_PER_BEACH } from '@/lib/data/seed'
import { apiFetch, cn, formatTime } from '@/lib/utils'

function spotsFor(beachId: string) {
  const spots: { code: string; type: 'ROW' | 'UMBRELLA' }[] = []
  for (let i = 1; i <= SPOTS_PER_BEACH.ROW; i++)
    spots.push({ code: `${beachId}-R${i}`, type: 'ROW' })
  for (let i = 1; i <= SPOTS_PER_BEACH.UMBRELLA; i++)
    spots.push({ code: `${beachId}-U${i}`, type: 'UMBRELLA' })
  return spots
}

export default function TicketsPage() {
  const { data } = useSWR<{ beaches: BeachVM[] }>('/api/beaches', apiFetch, {
    refreshInterval: 15000,
  })
  const beachId = data?.beaches[0]?.id ?? 'beach-01'
  const { data: bookingData, mutate } = useSWR<{ bookings: BookingVM[] }>(
    `/api/bookings?beachId=${beachId}`,
    apiFetch,
    { refreshInterval: 10000 },
  )

  const [selectedBeach, setSelectedBeach] = useState('beach-01')
  const [spotCode, setSpotCode] = useState('')
  const [visitorName, setVisitorName] = useState('')
  const [latest, setLatest] = useState<BookingVM | null>(null)
  const [qr, setQr] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const beaches = data?.beaches ?? []
  const activeBeach = selectedBeach || beachId
  const spots = spotsFor(activeBeach)
  const taken = new Set(
    (bookingData?.bookings ?? [])
      .filter((b) => b.status === 'ACTIVE')
      .map((b) => b.spotCode),
  )

  useEffect(() => {
    if (!latest) return
    let cancelled = false
    QRCode.toDataURL(latest.qrPayload, { width: 220, margin: 1, color: { dark: '#032b3a', light: '#ffffff' } })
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
          beachId: activeBeach,
          spotCode,
          spotType: spots.find((s) => s.code === spotCode)?.type ?? 'ROW',
          visitorName: visitorName.trim(),
        }),
      })
      setLatest(result.booking)
      setQr('')
      setMessage('Reserved. Show this ticket at the gate.')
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
      setMessage('Scanned. Occupancy updated.')
      void mutate()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Scan failed')
    } finally {
      setBusy(false)
    }
  }

  async function cleanLeft(id: string) {
    setBusy(true)
    try {
      const result = await apiFetch<{ booking: BookingVM }>(`/api/bookings/${id}/clean`, {
        method: 'POST',
      })
      setLatest(result.booking)
      setMessage('Thanks — 15 points added for leaving it clean.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not record cleanup')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold text-lagoon-dark">Reserve your place</p>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight">
          A spot, without the queue.
        </h1>
        <p className="mt-3 max-w-2xl text-ink/60">
          Pick a row or umbrella. The first reservation wins — the same spot cannot be
          booked twice.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card p-5 sm:p-6">
          <label className="block text-sm font-semibold" htmlFor="beach">
            Beach
          </label>
          <select
            id="beach"
            value={activeBeach}
            onChange={(e) => {
              setSelectedBeach(e.target.value)
              setSpotCode('')
              setLatest(null)
            }}
            className="mt-2 w-full rounded border border-ink/15 bg-white px-3 py-2.5"
          >
            {beaches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <p className="mt-6 text-sm font-semibold">Available spots</p>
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
                        ? 'border-lagoon bg-lagoon/10 text-ocean'
                        : 'border-ink/15 hover:border-lagoon',
                  )}
                >
                  {spot.type === 'ROW' ? `Row ${spot.code.slice(-2)}` : `Umbrella ${spot.code.slice(-2)}`}
                </button>
              )
            })}
          </div>

          <label className="mt-6 block text-sm font-semibold" htmlFor="visitor">
            Name on ticket
          </label>
          <input
            id="visitor"
            value={visitorName}
            onChange={(e) => setVisitorName(e.target.value)}
            placeholder="e.g. Sam"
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
          {message && <p className="mt-3 text-sm text-ink/60">{message}</p>}
        </section>

        <aside className="card p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <QrCode size={18} /> Your ticket
          </h2>
          {latest ? (
            <div className="mt-4 text-center">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="Ticket QR code" className="mx-auto h-44 w-44" />
              ) : (
                <div className="mx-auto grid h-44 w-44 place-items-center border border-dashed border-ink/20 text-sm text-ink/40">
                  Generating…
                </div>
              )}
              <p className="mt-3 font-semibold">{latest.visitorName}</p>
              <p className="text-sm text-ink/55">
                {latest.spotType} · {latest.spotCode.slice(-2)} · {formatTime(latest.createdAt)}
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-lagoon-dark">
                <Check size={13} /> {latest.status}
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={busy || latest.status === 'SCANNED'}
                  onClick={() => void scan(latest.id)}
                  className="inline-flex items-center justify-center gap-2 rounded bg-sand px-4 py-2.5 text-sm font-bold text-ocean disabled:opacity-50"
                >
                  <ScanLine size={15} /> Scan at gate
                </button>
                <button
                  type="button"
                  disabled={busy || latest.cleaned}
                  onClick={() => void cleanLeft(latest.id)}
                  className="inline-flex items-center justify-center gap-2 rounded border border-ink/15 px-4 py-2.5 text-sm font-bold text-ink/70 disabled:opacity-50"
                >
                  <Sparkles size={15} /> {latest.cleaned ? 'Clean-up recorded' : 'I left clean · +15'}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-4 rounded bg-mist p-4 text-sm text-ink/55">
              Reserve a spot to get a scannable QR ticket.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}
