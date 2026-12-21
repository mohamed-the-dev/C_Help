'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { Pause, Play, RotateCcw, Send } from 'lucide-react'
import type { BeachVM, Flag } from '@/lib/contracts'
import { apiFetch, cn, formatTime } from '@/lib/utils'
import { FlagBadge } from '@/components/shared/FlagBadge'

type StateRow = {
  beachId: string
  flag: Flag
  turbidityNTU: number
  lastReadingAt: string | null
}

export default function DemoPage() {
  const { data, mutate } = useSWR<{ beaches: BeachVM[] }>('/api/beaches', apiFetch, {
    refreshInterval: 5000,
  })
  const { data: stateData, mutate: mutateState } = useSWR<{ states: StateRow[] }>(
    '/api/demo/state',
    apiFetch,
    { refreshInterval: 5000 },
  )

  const [beachId, setBeachId] = useState('beach-07')
  const [turbidity, setTurbidity] = useState(35)
  const [temperature, setTemperature] = useState(27)
  const [battery, setBattery] = useState(91)
  const [override, setOverride] = useState<Flag | 'NONE'>('NONE')
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState('')

  async function send() {
    const payload = {
      deviceId: 'virtual-buoy-01',
      beachId,
      timestamp: new Date().toISOString(),
      turbidityNTU: turbidity,
      temperatureC: temperature,
      batteryPct: battery,
      flagOverride:
        override === 'NONE'
          ? null
          : { flag: override, expiresAt: new Date(Date.now() + 30 * 60_000).toISOString() },
    }
    try {
      await apiFetch('/api/ingest', { method: 'POST', body: JSON.stringify(payload) })
      void mutate()
      void mutateState()
      setMessage('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Ingest failed')
      setRunning(false)
    }
  }

  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => void send(), 8000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, beachId, turbidity, temperature, battery, override])

  async function reset() {
    try {
      await apiFetch('/api/demo/state', { method: 'DELETE' })
      setRunning(false)
      void mutate()
      void mutateState()
      setMessage('Demo data reset.')
    } catch {
      setMessage('Reset failed')
    }
  }

  const states = stateData?.states ?? []

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-lagoon-dark">Organizer tools</p>
          <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight">
            Virtual buoy.
          </h1>
          <p className="mt-3 max-w-2xl text-ink/60">
            This posts to the same ingest endpoint a real buoy uses. Change turbidity and
            watch the flag move on the map and in Command within seconds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void reset()}
          className="inline-flex items-center gap-2 rounded border border-ink/15 px-4 py-2 text-sm font-semibold hover:border-lagoon"
        >
          <RotateCcw size={14} /> Reset demo
        </button>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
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
            {(data?.beaches ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <Slider
            id="ntu"
            label="Turbidity"
            value={turbidity}
            min={0}
            max={100}
            suffix=" NTU"
            onChange={setTurbidity}
          />
          <Slider
            id="temp"
            label="Water temperature"
            value={temperature}
            min={10}
            max={40}
            suffix="°C"
            onChange={setTemperature}
          />
          <Slider
            id="battery"
            label="Buoy battery"
            value={battery}
            min={0}
            max={100}
            suffix="%"
            onChange={setBattery}
          />

          <label className="mt-6 block text-sm font-semibold" htmlFor="override">
            Manual flag override
          </label>
          <select
            id="override"
            value={override}
            onChange={(e) => setOverride(e.target.value as Flag | 'NONE')}
            className="mt-2 w-full rounded border border-ink/15 bg-white px-3 py-2.5"
          >
            <option value="NONE">None — classify from turbidity</option>
            <option value="GREEN">Force GREEN</option>
            <option value="YELLOW">Force YELLOW</option>
            <option value="RED">Force RED</option>
          </select>
          {override !== 'NONE' && (
            <p className="mt-1 text-xs text-ink/50">Override valid for 30 minutes.</p>
          )}

          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={() => void send()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded bg-ocean px-4 py-2.5 text-sm font-bold text-white"
            >
              <Send size={14} /> Send once
            </button>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className={cn(
                'inline-flex flex-1 items-center justify-center gap-2 rounded px-4 py-2.5 text-sm font-bold',
                running ? 'bg-sand text-ocean' : 'bg-lagoon text-ocean',
              )}
            >
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? 'Pause' : 'Every 8 s'}
            </button>
          </div>
          {message && <p className="mt-3 text-sm text-[var(--signal-red)]">{message}</p>}
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-ink/10 px-5 py-4">
            <h2 className="font-display text-lg font-bold">Current state</h2>
            <p className="text-xs text-ink/50">Updated from the ingest endpoint</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-mist text-left text-xs uppercase tracking-wide text-ink/50">
                <tr>
                  <th className="px-5 py-2">Beach</th>
                  <th className="px-3 py-2">Flag</th>
                  <th className="px-3 py-2">NTU</th>
                  <th className="px-3 py-2">Last reading</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {states.map((s) => (
                  <tr key={s.beachId}>
                    <td className="px-5 py-2 font-medium">{s.beachId}</td>
                    <td className="px-3 py-2">
                      <FlagBadge flag={s.flag} size="sm" />
                    </td>
                    <td className="px-3 py-2 tabular-nums">{s.turbidityNTU}</td>
                    <td className="px-3 py-2 text-ink/55">{formatTime(s.lastReadingAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  suffix: string
  onChange: (value: number) => void
}) {
  return (
    <div className="mt-6">
      <div className="flex items-baseline justify-between">
        <label className="font-semibold" htmlFor={id}>
          {label}
        </label>
        <span className="text-sm font-bold tabular-nums text-ocean">
          {value}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[var(--lagoon)]"
      />
    </div>
  )
}
