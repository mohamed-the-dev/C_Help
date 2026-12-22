'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { Bike, Crosshair, MapPin, Wind } from 'lucide-react'
import type { BeachVM } from '@/lib/contracts'
import {
  estimateRouteImpact,
  estimateRouteOffline,
  haversineKm,
} from '@/lib/contracts/routing'
import { apiFetch, cn, formatTime } from '@/lib/utils'
import { BeachMap } from './BeachMap'
import { FlagBadge, FlagDescription } from '@/components/shared/FlagBadge'
import { DemoLink } from '@/components/shared/DemoLink'

type Filter = 'ALL' | 'FAMILY' | 'SAFEST'
type Point = { latitude: number; longitude: number }

const DEFAULT_ORIGIN: Point = { latitude: 31.2, longitude: 29.95 }
const FLAG_PENALTY: Record<BeachVM['flag'], number> = { GREEN: 0, YELLOW: 1.5, RED: 4 }

export function CoastExplorer() {
  const { data, isLoading, error, mutate } = useSWR<{ beaches: BeachVM[]; demo: boolean }>(
    '/api/beaches',
    (url: string) => apiFetch(url),
    { refreshInterval: 15000, revalidateOnFocus: true },
  )

  const [filter, setFilter] = useState<Filter>('ALL')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [origin, setOrigin] = useState<Point>(DEFAULT_ORIGIN)
  const [route, setRoute] = useState<Awaited<ReturnType<typeof estimateRouteImpact>> | null>(null)
  const [routing, setRouting] = useState(false)
  const [message, setMessage] = useState('')

  const beaches = useMemo(() => data?.beaches ?? [], [data?.beaches])
  const selected = beaches.find((b) => b.id === selectedId) ?? null

  const visible = useMemo(() => {
    let rows = [...beaches]
    if (filter === 'FAMILY') rows = rows.filter((b) => b.familyFriendly)
    if (filter === 'SAFEST') {
      rows.sort((a, b) => {
        const da = haversineKm(origin, a) + FLAG_PENALTY[a.flag]
        const db = haversineKm(origin, b) + FLAG_PENALTY[b.flag]
        return da - db
      })
    }
    return rows
  }, [beaches, filter, origin])

  const counts = useMemo(
    () => ({
      GREEN: beaches.filter((b) => b.flag === 'GREEN').length,
      YELLOW: beaches.filter((b) => b.flag === 'YELLOW').length,
      RED: beaches.filter((b) => b.flag === 'RED').length,
    }),
    [beaches],
  )

  function locate() {
    if (!navigator.geolocation) {
      setMessage('Location is unavailable in this browser — using the city centre.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
        setFilter('SAFEST')
        setMessage('Showing nearest and safest beaches from your location.')
      },
      () => setMessage('Location permission denied — using the city centre.'),
      { timeout: 6000 },
    )
  }

  async function planRoute(beach: BeachVM) {
    setRouting(true)
    setMessage('')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 4000)
    try {
      const url =
        'https://router.project-osrm.org/route/v1/foot/' +
        `${origin.longitude},${origin.latitude};${beach.longitude},${beach.latitude}` +
        '?overview=false'
      const res = await fetch(url, { signal: controller.signal })
      if (!res.ok) throw new Error('routing unavailable')
      const json = (await res.json()) as {
        routes?: { distance: number; duration: number }[]
      }
      const leg = json.routes?.[0]
      if (!leg) throw new Error('no route')
      setRoute(estimateRouteImpact(leg.distance / 1000, leg.duration / 60))
      setMessage('Route from OSM routing service.')
    } catch {
      setRoute(estimateRouteOffline(origin, beach))
      setMessage('Routing service unreachable — using offline estimate.')
    } finally {
      clearTimeout(timer)
      setRouting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Live signal board */}
      <section className="grid gap-3 sm:grid-cols-3 stagger">
        {(['GREEN', 'YELLOW', 'RED'] as const).map((flag) => (
          <div key={flag} className="card card-hover flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <FlagBadge flag={flag} />
              <span className="text-xs text-ink/45">
                {flag === 'GREEN' ? 'swim' : flag === 'YELLOW' ? 'caution' : 'closed'}
              </span>
            </div>
            <span className="font-display text-3xl font-extrabold tabular-nums text-ink">
              {counts[flag]}
            </span>
          </div>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card reveal overflow-hidden" aria-label="Beach map">
          <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
            <div>
              <p className="font-display text-lg font-bold text-ink">Coast map</p>
              <p className="text-xs text-ink/50">Checkpoints on the shoreline. Tap a pin for details.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1 text-xs font-semibold text-ink/65">
              <span className="live-dot h-2 w-2 rounded-full bg-lagoon" />
              Live
            </span>
          </div>
          <div className="h-[420px] w-full sm:h-[520px]">
            <BeachMap
              beaches={beaches}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 px-4 py-3">
            {(
              [
                ['ALL', 'All beaches'],
                ['FAMILY', 'Family Mode'],
                ['SAFEST', 'Nearest & Safest'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm font-semibold transition-colors',
                  filter === value
                    ? 'bg-ocean text-white'
                    : 'bg-mist text-ink/70 hover:bg-sand/60',
                )}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={locate}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-sm font-semibold text-ink/70 hover:border-lagoon hover:text-ocean"
            >
              <Crosshair size={14} /> Use my location
            </button>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="card reveal reveal-delay-1">
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <h2 className="font-display text-lg font-bold text-ink">
                {filter === 'FAMILY' ? 'Family beaches' : filter === 'SAFEST' ? 'Nearest & safest' : 'All beaches'}
              </h2>
              <button
                type="button"
                onClick={() => void mutate()}
                className="text-xs font-semibold text-lagoon-dark hover:underline"
              >
                Refresh
              </button>
            </div>
            {isLoading ? (
              <p className="p-5 text-sm text-ink/50">Reading the coastline…</p>
            ) : error ? (
              <p className="p-5 text-sm text-[var(--signal-red)]">Could not load flags.</p>
            ) : (
              <ul className="max-h-[420px] divide-y divide-ink/10 overflow-y-auto">
                {visible.map((beach, i) => (
                  <li key={beach.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(beach.id)
                        setRoute(null)
                      }}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-mist',
                        selectedId === beach.id && 'bg-mist',
                      )}
                    >
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ocean/6 text-xs font-bold text-ocean/65">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold">{beach.name}</span>
                          <FlagBadge flag={beach.flag} size="sm" showLabel={false} />
                        </span>
                        <span className="mt-0.5 flex items-center gap-3 text-xs text-ink/55">
                          <span>{beach.turbidityNTU} NTU</span>
                          <span>{beach.occupancy}% full</span>
                          {beach.familyFriendly && <span>Family</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {selected && (
            <section className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold">{selected.name}</h2>
                  <FlagDescription flag={selected.flag} />
                </div>
                <FlagBadge flag={selected.flag} />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded bg-mist px-3 py-2">
                  <dt className="text-xs text-ink/55">Water</dt>
                  <dd className="font-semibold tabular-nums">{selected.temperatureC}°C</dd>
                </div>
                <div className="rounded bg-mist px-3 py-2">
                  <dt className="text-xs text-ink/55">Turbidity</dt>
                  <dd className="font-semibold tabular-nums">{selected.turbidityNTU} NTU</dd>
                </div>
                <div className="rounded bg-mist px-3 py-2">
                  <dt className="text-xs text-ink/55">Occupancy now</dt>
                  <dd className="font-semibold tabular-nums">{selected.occupancy}%</dd>
                </div>
                <div className="rounded bg-mist px-3 py-2">
                  <dt className="text-xs text-ink/55">Predicted</dt>
                  <dd className="font-semibold tabular-nums">{selected.predictedOccupancy}%</dd>
                </div>
              </dl>

              <p className="mt-3 text-xs text-ink/45">
                Last reading {formatTime(selected.lastReadingAt)}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={routing}
                  onClick={() => void planRoute(selected)}
                  className="inline-flex items-center gap-2 rounded-full bg-lagoon px-4 py-2 text-sm font-bold text-ocean disabled:opacity-60"
                >
                  <Bike size={15} /> {routing ? 'Planning…' : 'Eco-GPS route'}
                </button>
                <DemoLink
                  href={`/tickets?beach=${selected.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-ocean/20 px-4 py-2 text-sm font-bold text-ocean hover:border-lagoon"
                >
                  <MapPin size={15} /> Book a spot
                </DemoLink>
              </div>

              {route && (
                <div className="mt-4 rounded border border-lagoon/25 bg-lagoon/5 p-4">
                  <p className="text-sm font-semibold text-ocean">
                    {route.distanceKm} km · {route.durationMin} min by bike or on foot
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/70">
                    <Wind size={15} /> {route.co2SavedKg} kg CO₂ and {route.fuelSavedL} L fuel saved
                  </p>
                  {message && <p className="mt-2 text-xs text-ink/50">{message}</p>}
                </div>
              )}
              {!route && message && <p className="mt-3 text-xs text-ink/50">{message}</p>}
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
