'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Crosshair, Send } from 'lucide-react'
import type { BeachVM, ReportCategory, ReportVM } from '@/lib/contracts'
import { apiFetch } from '@/lib/utils'

const CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: 'LITTER', label: 'Litter' },
  { value: 'OIL_SPILL', label: 'Oil spill' },
  { value: 'BROKEN_GLASS', label: 'Broken glass' },
  { value: 'DROWNING_RISK', label: 'Drowning risk' },
  { value: 'ILLEGAL_BOATING', label: 'Illegal boating' },
  { value: 'OTHER', label: 'Something else' },
]

export default function ReportsPage() {
  const { data, mutate } = useSWR<{ reports: ReportVM[] }>('/api/reports', apiFetch, {
    refreshInterval: 10000,
  })
  const { data: beachData } = useSWR<{ beaches: BeachVM[] }>('/api/beaches', apiFetch)

  const [beachId, setBeachId] = useState('beach-01')
  const [category, setCategory] = useState<ReportCategory>('LITTER')
  const [note, setNote] = useState('')
  const [point, setPoint] = useState({ latitude: 31.2, longitude: 29.95 })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  function locate() {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setPoint({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => setMessage('Location unavailable — report will use the beach centre.'),
      { timeout: 6000 },
    )
  }

  async function submit() {
    setBusy(true)
    setMessage('')
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ beachId, category, note, ...point }),
      })
      setMessage('Report sent to the responsible authority.')
      setNote('')
      void mutate()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not send report')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm font-semibold text-lagoon-dark">Eco-Guardian</p>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight">
          See something? Send it.
        </h1>
        <p className="mt-3 max-w-2xl text-ink/60">
          Reports go straight to the authority that can act on them. Verified reports earn
          50 points.
        </p>
      </header>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="card p-6">
          <label className="block text-sm font-semibold" htmlFor="beach">
            Beach
          </label>
          <select
            id="beach"
            value={beachId}
            onChange={(e) => setBeachId(e.target.value)}
            className="mt-2 w-full rounded border border-ink/15 bg-white px-3 py-2.5"
          >
            {(beachData?.beaches ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <label className="mt-5 block text-sm font-semibold" htmlFor="category">
            What did you see?
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ReportCategory)}
            className="mt-2 w-full rounded border border-ink/15 bg-white px-3 py-2.5"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <label className="mt-5 block text-sm font-semibold" htmlFor="note">
            Details
          </label>
          <textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Where exactly? Any details that help."
            className="mt-2 w-full rounded border border-ink/15 bg-white px-3 py-2.5"
          />

          <button
            type="button"
            onClick={locate}
            className="mt-4 inline-flex items-center gap-2 rounded border border-ink/15 px-3 py-2 text-sm font-semibold hover:border-lagoon"
          >
            <Crosshair size={14} /> Attach my location
          </button>
          <p className="mt-1 text-xs text-ink/45">
            {point.latitude.toFixed(4)}, {point.longitude.toFixed(4)}
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => void submit()}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded bg-ocean px-5 py-3 text-sm font-bold text-white hover:bg-ocean-800 disabled:opacity-60"
          >
            <Send size={15} /> Send report
          </button>
          {message && <p className="mt-3 text-sm text-ink/65">{message}</p>}
        </section>

        <section className="card p-6">
          <h2 className="font-display text-lg font-bold">Recent reports</h2>
          <ul className="mt-4 divide-y divide-ink/10">
            {(data?.reports ?? []).length === 0 && (
              <li className="py-6 text-sm text-ink/50">No reports yet.</li>
            )}
            {(data?.reports ?? []).slice().reverse().map((report) => (
              <li key={report.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{report.category.replaceAll('_', ' ')}</span>
                  <span
                    className={
                      report.status === 'VERIFIED'
                        ? 'text-xs font-bold text-[var(--signal-green)]'
                        : 'text-xs font-bold text-[var(--signal-amber)]'
                    }
                  >
                    {report.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink/55"> Routed to {report.authority}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
