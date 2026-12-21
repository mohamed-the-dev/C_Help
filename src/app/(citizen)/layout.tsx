import { Header } from '@/components/shared/Header'

export default function CitizenLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-ink/10 bg-white py-6 text-center text-xs text-ink/50">
        C_Help · a safer coast, one signal at a time
      </footer>
    </div>
  )
}
