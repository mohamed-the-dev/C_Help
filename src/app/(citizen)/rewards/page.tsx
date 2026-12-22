'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { ArrowRight, Camera, Coffee, Gift, ShieldCheck, Sparkles, Waves } from 'lucide-react'
import type { ImpactVM } from '@/lib/contracts'
import { REWARD_COSTS } from '@/lib/data/seed'
import { apiFetch, formatTime } from '@/lib/utils'
import { DemoLink } from '@/components/shared/DemoLink'

type LedgerEntry = {
  id: string
  points: number
  reason: string
  refId: string
  createdAt: string
}

const REWARDS = [
  {
    id: 'FREE_DRINK' as const,
    name: 'Cold drink',
    note: 'Redeem at a partner kiosk.',
    icon: Coffee,
  },
  {
    id: 'TOWEL_KIT' as const,
    name: 'Towel kit',
    note: 'A small thank-you for a cleaner beach.',
    icon: Waves,
  },
]

function reasonLabel(reason: string) {
  const map: Record<string, string> = {
    BOOKING: 'Spot reserved',
    CLEAN_LEFT: 'Cleanup verified',
    RATING: 'Beach rating',
    VERIFIED_REPORT: 'Report verified',
    REDEEM: 'Reward redeemed',
  }
  return map[reason] ?? reason.toLowerCase().replaceAll('_', ' ')
}

export default function RewardsPage() {
  const { data: impactData, mutate: mutateImpact } = useSWR<{ impact: ImpactVM }>('/api/impact', apiFetch, {
    refreshInterval: 10000,
  })
  const { data: ledgerData, mutate } = useSWR<{ ledger: LedgerEntry[] }>(
    '/api/ledger',
    apiFetch,
    { refreshInterval: 10000 },
  )
  const [busy, setBusy] = useState<'' | 'FREE_DRINK' | 'TOWEL_KIT'>('')
  const [message, setMessage] = useState('')

  const points = impactData?.impact.pointsTotal ?? 0

  async function redeem(rewardId: 'FREE_DRINK' | 'TOWEL_KIT') {
    setBusy(rewardId)
    setMessage('')
    try {
      const result = await apiFetch<{ remainingPoints: number }>('/api/rewards/redeem', {
        method: 'POST',
        body: JSON.stringify({ rewardId }),
      })
      setMessage(`Redeemed. You have ${result.remainingPoints} points left.`)
      void mutate()
      void mutateImpact()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not redeem')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <p className="text-sm font-semibold tracking-wide text-lagoon-dark">Rewards</p>
          <h1 className="font-display mt-2 max-w-2xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Small actions, real credit.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink/65">
            Reserve a spot, rate a beach, report an issue, or clean up what others left behind.
            Points are added when the action is confirmed.
          </p>

          <section className="mt-8 rounded border border-ocean/10 bg-ocean px-6 py-6 text-white">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-sm text-white/65">Available balance</p>
                <p className="font-display mt-1 text-5xl font-extrabold tabular-nums">{points}</p>
                <p className="mt-2 text-sm text-white/65">points</p>
              </div>
              <div className="grid gap-2 text-sm text-white/75">
                <p className="flex items-center gap-2"><Camera size={14} className="text-sand" /> Verified cleanup: +15</p>
                <p className="flex items-center gap-2"><ShieldCheck size={14} className="text-sand" /> Verified report: +50</p>
                <p className="flex items-center gap-2"><Sparkles size={14} className="text-sand" /> Rating or booking: +5</p>
              </div>
            </div>
          </section>

          <section className="mt-8">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-ink">Redeem</h2>
              <p className="text-sm text-ink/50">Choose a reward when you have enough points.</p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {REWARDS.map((reward) => {
                const cost = REWARD_COSTS[reward.id]
                const canAfford = points >= cost
                return (
                  <div key={reward.id} className="card p-5">
                    <div className="flex items-start justify-between gap-4">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sand/80 text-ocean">
                        <reward.icon size={20} />
                      </span>
                      <span className="rounded-full bg-mist px-2.5 py-1 text-xs font-bold text-ink/65">
                        {cost} pts
                      </span>
                    </div>
                    <p className="mt-4 font-display text-xl font-bold text-ink">{reward.name}</p>
                    <p className="mt-1 text-sm text-ink/60">{reward.note}</p>
                    <button
                      type="button"
                      disabled={busy !== '' || !canAfford}
                      onClick={() => void redeem(reward.id)}
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-ocean px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Gift size={14} /> {busy === reward.id ? 'Redeeming...' : canAfford ? 'Redeem' : `Need ${cost - points} more`}
                    </button>
                  </div>
                )
              })}
            </div>
            {message && <p className="mt-4 text-sm text-ink/70">{message}</p>}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <p className="text-sm font-semibold text-lagoon-dark">Earn by cleaning</p>
            <h2 className="font-display mt-2 text-xl font-bold text-ink">Prove the cleanup</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              Take a before photo, clean the spot, then take an after photo. Our AI compares both images and awards points only when it can see a real improvement.
            </p>
            <DemoLink
              href="/tickets"
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-ocean hover:text-lagoon-dark"
            >
              Open my ticket <ArrowRight size={15} />
            </DemoLink>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-lg font-bold text-ink">Activity</h2>
            <ul className="mt-4 divide-y divide-ink/10">
              {(ledgerData?.ledger ?? []).length === 0 && (
                <li className="py-5 text-sm text-ink/50">No activity yet. A booking or rating is the quickest way to start.</li>
              )}
              {(ledgerData?.ledger ?? []).slice(0, 12).map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-ink">{reasonLabel(entry.reason)}</p>
                    <p className="text-xs text-ink/45">{formatTime(entry.createdAt)}</p>
                  </div>
                  <span className={entry.points > 0 ? 'font-bold tabular-nums text-lagoon-dark' : 'font-bold tabular-nums text-ink/55'}>
                    {entry.points > 0 ? '+' : ''}
                    {entry.points}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
