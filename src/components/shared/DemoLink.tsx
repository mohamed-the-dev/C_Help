'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ComponentProps } from 'react'

/**
 * Link that carries ?demo=1 across in-app navigation without reading
 * window.location during render (which would break hydration).
 */
export function DemoLink({ href, onClick, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter()
  const path = typeof href === 'string' ? href : ''

  return (
    <Link
      href={href}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0 ||
          !path
        ) {
          return
        }
        const isDemo =
          typeof window !== 'undefined' &&
          new URLSearchParams(window.location.search).get('demo') === '1'
        if (isDemo && !new URLSearchParams(path.split('?')[1] ?? '').has('demo')) {
          event.preventDefault()
          router.push(`${path}${path.includes('?') ? '&' : '?'}demo=1`)
        }
      }}
      {...props}
    />
  )
}
