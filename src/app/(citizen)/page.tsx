import { CoastExplorer } from '@/components/map/CoastExplorer'

export default function HomePage() {
  return (
    <div>
      <section className="bg-ocean px-4 py-12 text-white sm:px-6 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 flex items-center gap-2 text-sm text-sand">
            <span className="h-2 w-2 animate-pulse rounded-full bg-lagoon" />
            Live from the coast
          </p>
          <h1 className="font-display max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Know the water before you go in.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
            Current safety flags from every beach, family-friendly filters, and a cleaner
            route to get there. Updated every few seconds.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <CoastExplorer />
      </div>
    </div>
  )
}
