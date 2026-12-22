import { Header } from '@/components/shared/Header'

export default function CitizenLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-ink/10 bg-white/70 py-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-sm text-ink/55 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-semibold text-ink/70">C_Help</p>
          <p>Live beach safety, cleaner visits, and proof that the work happened.</p>
        </div>
      </footer>
    </div>
  )
}
