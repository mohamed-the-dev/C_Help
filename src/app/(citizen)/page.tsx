import { CoastExplorer } from '@/components/map/CoastExplorer'

export default function HomePage() {
  return (
    <div>
      <section className="overflow-hidden border-b border-ink/10 bg-ocean text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
          <div className="reveal">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-sand">
              <span className="live-dot h-2 w-2 rounded-full bg-lagoon" />
              Live beach conditions
            </p>
            <h1 className="font-display mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-6xl">
              Know the water before you go in.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/72 sm:text-lg">
              Check safety flags, find a family-friendly spot, reserve a place, and help keep the coast clean.
            </p>
          </div>
          <div className="reveal reveal-delay-2 grid grid-cols-3 gap-3 border-t border-white/12 pt-5 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
            <div>
              <p className="font-display text-2xl font-extrabold text-sand">12</p>
              <p className="mt-1 text-xs leading-relaxed text-white/60">beaches on the map</p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-sand">Live</p>
              <p className="mt-1 text-xs leading-relaxed text-white/60">flag updates</p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-sand">+15</p>
              <p className="mt-1 text-xs leading-relaxed text-white/60">points for cleanup</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <CoastExplorer />
      </div>
    </div>
  )
}
