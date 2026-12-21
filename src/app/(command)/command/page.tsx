'use client'

import useSWR from 'swr'
import { Check, Download, TriangleAlert } from 'lucide-react'
import type { AlertVM, BeachVM, ImpactVM, ReportVM } from '@/lib/contracts'
import { FlagBadge } from '@/components/shared/FlagBadge'
import { apiFetch, addDemoParam, cn, formatTime } from '@/lib/utils'

type Snapshot = {
  states: {
    beachId: string
    flag: BeachVM['flag']
    turbidityNTU: number
    temperatureC: number
    batteryPct: number
    occupancy: number
    incoming: number
    predictedOccupancy: number
    lastReadingAt: string | null
  }[]
  alerts: AlertVM[]
  reports: ReportVM[]
  impact: ImpactVM
}

export default function CommandPage() {
  const { data: beachData } = useSWR<{ beaches: BeachVM[] }>('/api/beaches', apiFetch, {
    refreshInterval: 15000,
  })
  const { data, mutate } = useSWR<Snapshot>('/api/demo/state', apiFetch, {
    refreshInterval: 15000,
  })

  const beaches = beachData?.beaches ?? []
  const names = new Map(beaches.map((b) => [b.id, b.name]))
  const states = data?.states ?? []
  const openAlerts = (data?.alerts ?? []).filter((a) => a.status === 'OPEN')

  async function verify(id: string) {
    await apiFetch(`/api/reports/${id}/verify`, { method: 'POST' })
    void mutate()
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-lagoon-dark">Researcher / admin</p>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Command Center
          </h1>
          <p className="mt-2 text-sm text-ink/55">
            Live flag state, alerts and impact — refreshed every 15 seconds.
          </p>
        </div>
        <a
          href={addDemoParam('/api/export.csv')}
          className="inline-flex items-center gap-2 rounded bg-ocean px-4 py-2.5 text-sm font-bold text-white"
        >
          <Download size={15} /> Export CSV
        </a>
      </header>

      <section className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Beaches live" value={String(states.length)} />
        <Kpi label="Open alerts" value={String(openAlerts.length)} alert={openAlerts.length > 0} />
        <Kpi label="Verified reports" value={String(data?.impact.verifiedReports ?? 0)} />
        <Kpi label="CO₂ saved" value={`${data?.impact.co2SavedKg ?? 0} kg`} />
      </section>

      {openAlerts.length > 0 && (
        <section className="mt-6 border-l-4 border-[var(--signal-amber)] bg-white p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <TriangleAlert size={18} className="text-[var(--signal-amber)]" /> Open alerts
          </h2>
          <ul className="mt-3 space-y-2">
            {openAlerts.map((alert) => (
              <li key={alert.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  <span className="mr-2 rounded bg-mist px-2 py-0.5 text-xs font-bold">
                    {alert.kind}
                  </span>
                  {alert.message}
                </span>
                <span className="text-xs text-ink/45">{formatTime(alert.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card overflow-hidden">
          <div className="border-b border-ink/10 px-5 py-4">
            <h2 className="font-display text-lg font-bold">Live beach state</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-mist text-left text-xs text-ink/50">
                <tr>
                  <th className="px-4 py-2">Beach</th>
                  <th className="px-3 py-2">Flag</th>
                  <th className="px-3 py-2">NTU</th>
                  <th className="px-3 py-2">Occupancy</th>
                  <th className="px-3 py-2">Predicted</th>
                  <th className="px-3 py-2">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {states.map((s) => (
                  <tr key={s.beachId} className="hover:bg-mist/60">
                    <td className="px-4 py-2 font-semibold">
                      {names.get(s.beachId) ?? s.beachId}
                    </td>
                    <td className="px-3 py-2"><FlagBadge flag={s.flag} size="sm" /></td>
                    <td className="px-3 py-2 tabular-nums">{s.turbidityNTU}</td>
                    <td className="px-3 py-2 tabular-nums">{s.occupancy}%</td>
                    <td className="px-3 py-2 tabular-nums">{s.predictedOccupancy}%</td>
                    <td className="px-3 py-2 text-ink/50">{formatTime(s.lastReadingAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="card p-5">
          <h2 className="font-display text-lg font-bold">Pending reports</h2>
          <ul className="mt-3 divide-y divide-ink/10">
            {(data?.reports ?? []).filter((r) => r.status === 'OPEN').length === 0 && (
              <li className="py-5 text-sm text-ink/50">Nothing to verify.</li>
            )}
            {(data?.reports ?? [])
              .filter((r) => r.status === 'OPEN')
              .map((report) => (
                <li key={report.id} className="py-3">
                  <p className="text-sm font-semibold">{report.category.replaceAll('_', ' ')}</p>
                  <p className="mt-0.5 text-xs text-ink/55">
                    {names.get(report.beachId) ?? report.beachId} · {report.authority}
                  </p>
                  <button
                    type="button"
                    onClick={() => void verify(report.id)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--signal-green)]/40 px-3 py-1 text-xs font-bold text-[var(--signal-green)]"
                  >
                    <Check size={13} /> Verify · +50
                  </button>
                </li>
              ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}

function Kpi({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className={cn('card px-4 py-4', alert && 'border-[var(--signal-amber)]')}>
      <p className="text-xs text-ink/55">{label}</p>
      <p className="font-display mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
    </div>
  )
}
