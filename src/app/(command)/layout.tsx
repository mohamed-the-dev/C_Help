import { Header } from '@/components/shared/Header'

export default function CommandLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-mist">
      <Header />
      <main className="flex-1">{children}</main>
    </div>
  )
}
