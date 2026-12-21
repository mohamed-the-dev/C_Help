'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Radio } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DemoLink } from './DemoLink'

const LINKS = [
  { href: '/', label: 'Coast' },
  { href: '/tickets', label: 'Tickets' },
  { href: '/rating', label: 'Rate' },
  { href: '/reports', label: 'Report' },
  { href: '/rewards', label: 'Rewards' },
  { href: '/demo', label: 'Simulator' },
]

export function Header() {
  const pathname = usePathname()
  return (
    <header className="sticky top-0 z-40 bg-ocean text-white">
      <div className="signal-strip" aria-hidden>
        <span className="bg-[var(--signal-green)]" />
        <span className="bg-[var(--signal-amber)]" />
        <span className="bg-[var(--signal-red)]" />
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <DemoLink href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-white">
            <Image
              src="/logo.png"
              alt="C_Help logo"
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
              priority
            />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight">C_Help</span>
        </DemoLink>

        <nav className="no-scrollbar -mx-2 flex flex-1 items-center gap-1 overflow-x-auto px-2">
          {LINKS.map((link) => {
            const active = pathname === link.href
            return (
              <DemoLink
                key={link.href}
                href={link.href}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-white/15 text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white',
                )}
              >
                {link.label}
              </DemoLink>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 text-xs text-white/70 lg:flex">
          <Radio size={14} className="text-lagoon" />
          <span>Live flags</span>
        </div>
        <DemoLink
          href="/command"
          className={cn(
            'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
            pathname === '/command'
              ? 'border-lagoon bg-lagoon text-ocean'
              : 'border-white/25 text-white/80 hover:border-lagoon hover:text-white',
          )}
        >
          Command
        </DemoLink>
      </div>
    </header>
  )
}
