'use client'

import dynamic from 'next/dynamic'
import type { BeachVM } from '@/lib/contracts'

const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-[#dfe9e4] text-sm text-ink/50">
      Loading coastline…
    </div>
  ),
})

export function BeachMap(props: {
  beaches: BeachVM[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  return <LeafletMap {...props} />
}
