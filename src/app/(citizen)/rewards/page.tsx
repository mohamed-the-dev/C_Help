'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Coffee, Gift, Waves } from 'lucide-react'
import type { ImpactVM } from '@/lib/contracts'
import { REWARD_COSTS } from '@/lib/data/seed'
import { apiFetch, formatTime } from '@/lib/utils'

type LedgerEntry = {
  id: string
  points: number
  reason: string
  refId: string
  createdAt: string
}

export default function RewardsPage() {
  const { data: impactData } = useSWR<{ impact: ImpactVM }>('/api/impact', apiFetch, {
    refreshInterval: 10000,
  })
  const { data: ledgerData, mutate } = useSWR<{ ledger: LedgerEntry[] }>(
    '/api/ledger',
    apiFetch,
    { refreshInterval: 10000 },
  )
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const points = impactData?.impact.pointsTotal ?? 0

  async function redeem(rewardId: 'FREE_DRINK' | 'TOWEL_KIT') {
    setBusy(true)
    setMessage('')
    try {
      const result = await apiFetch<{ remainingPoints: number }>('/api/rewards/redeem', {
        method: 'POST',
        body: JSON.stringify({ rewardId }),
      })
      setMessage(`Redeemed. ${result.remainingPoints} points left.`)
      void mutate()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not redeem')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm font-semibold text-lagoon-dark">Your wallet</p>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight">Points & rewards.</h1>
      </header>

      <section className="mt-8 flex items-center justify-between border-y-2 border-ocean py-6">
        <div>
          <p className="text-sm text-ink/55">Available points</p>
          <p className="font-display text-5xl font-extrabold tabular-nums text-ocean">{points}</p>
        </div>
        <div className="text-right text-sm text-ink/55">
          <p>Clean-ups +15</p>
          <p>Ratings +5 · Reports +50</p>
        </div>
      </section>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {[
          { id: 'FREE_DRINK' as const, name: 'Cold drink', icon: Coffee },
          { id: 'TOWEL_KIT' as const, name: 'Towel kit', icon: Waves },
        ].map((reward) => (
          <div key={reward.id} className="card flex items-center gap-4 p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sand text-ocean">
              <reward.icon size={20} />
            </span>
            <div className="flex-1">
              <p className="font-bold">{reward.name}</p>
              <p className="text-sm text-ink/55">{REWARD_COSTS[reward.id]} points</p>
            </div>
            <button
              type="button"
              disabled={busy || points < REWARD_COSTS[reward.id]}
              onClick={() => void redeem(reward.id)}
              className="inline-flex items-center gap-1.5 rounded-full bg-ocean px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              <Gift size={13} /> Redeem
            </button>
          </div>
        ))}
      </div>
      {message && <p className="mt-4 text-sm text-ink/65">{message}</p>}

      <section className="mt-10">
        <h2 className="font-display text-lg font-bold">How you earned them</h2>
        <ul className="mt-3 divide-y divide-ink/10 rounded border border-ink/10 bg-white px-4">
          {(ledgerData?.ledger ?? []).length === 0 && (
            <li className="py-5 text-sm text-ink/50">No activity yet.</li>
          )}
          {(ledgerData?.ledger ?? []).slice(0, 12).map((entry) => (
            <li key={entry.id} className="flex items-center justify-between py-3 text-sm">
              <span className="capitalize">{entry.reason.toLowerCase().replaceAll('_', ' ')}</span>
              <span className="flex items-center gap-3">
                <span className="font-bold tabular-nums text-ocean">
                  {entry.points > 0 ? '+' : ''}
                  {entry.points}
                </span>
                <span className="text-xs text-ink/40">{formatTime(entry.createdAt)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
