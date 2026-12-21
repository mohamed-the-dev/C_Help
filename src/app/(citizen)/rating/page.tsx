'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Star } from 'lucide-react'
import type { BeachVM } from '@/lib/contracts'
import { apiFetch } from '@/lib/utils'

const AXES = [
  { key: 'cleanliness', label: 'Cleanliness', hint: 'Sand, litter and facilities' },
  { key: 'safety', label: 'Safety', hint: 'Lifeguards and visibility' },
  { key: 'dataAccuracy', label: 'Data accuracy', hint: 'Did the flag match the water?' },
] as const

export default function RatingPage() {
  const { data } = useSWR<{ beaches: BeachVM[] }>('/api/beaches', apiFetch)
  const [beachId, setBeachId] = useState('beach-01')
  const [values, setValues] = useState({ cleanliness: 4, safety: 4, dataAccuracy: 4 })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true)
    setMessage('')
    try {
      const result = await apiFetch<{ pointsAwarded: number }>('/api/ratings', {
        method: 'POST',
        body: JSON.stringify({ beachId, ...values }),
      })
      setMessage(
        `Thanks — ${result.pointsAwarded} points added.` +
          (values.dataAccuracy <= 3 ? ' Calibration alert sent to Command Center.' : ''),
      )
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save rating')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm font-semibold text-lagoon-dark">Tell us what you found</p>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight">Rate the beach.</h1>
        <p className="mt-3 text-ink/60">
          Three quick ratings keep the flag honest and earn you points.
        </p>
      </header>

      <section className="card mt-8 p-6">
        <label className="block text-sm font-semibold" htmlFor="beach">
          Beach
        </label>
        <select
          id="beach"
          value={beachId}
          onChange={(e) => setBeachId(e.target.value)}
          className="mt-2 w-full rounded border border-ink/15 bg-white px-3 py-2.5"
        >
          {(data?.beaches ?? []).map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <div className="mt-6 space-y-6">
          {AXES.map((axis) => (
            <div key={axis.key}>
              <div className="flex items-baseline justify-between">
                <label className="font-semibold" htmlFor={axis.key}>
                  {axis.label}
                </label>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-ocean">
                  {values[axis.key]}/5 <Star size={13} fill="currentColor" />
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink/50">{axis.hint}</p>
              <input
                id={axis.key}
                type="range"
                min={1}
                max={5}
                step={1}
                value={values[axis.key]}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [axis.key]: Number(e.target.value) }))
                }
                className="mt-3 w-full accent-[var(--lagoon)]"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void submit()}
          className="mt-8 w-full rounded bg-ocean px-5 py-3 text-sm font-bold text-white hover:bg-ocean-800 disabled:opacity-60"
        >
          Submit rating · +5 points
        </button>
        {message && <p className="mt-3 text-sm text-ink/65">{message}</p>}
      </section>
    </div>
  )
}
