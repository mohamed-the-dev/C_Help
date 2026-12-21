import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = path.includes('demo=1') ? path : addDemoParam(path)
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const message = body?.error?.message ?? `Request failed (${res.status})`
    throw new Error(message)
  }
  return body as T
}

/** Preserve ?demo=1 across navigations when running offline demo mode. */
export function addDemoParam(path: string) {
  if (typeof window === 'undefined') return path
  const demo = new URLSearchParams(window.location.search).get('demo')
  if (demo !== '1') return path
  return path.includes('?') ? `${path}&demo=1` : `${path}?demo=1`
}

export function demoHref(path: string) {
  if (typeof window === 'undefined') return path
  const demo = new URLSearchParams(window.location.search).get('demo')
  return demo === '1' ? `${path}${path.includes('?') ? '&' : '?'}demo=1` : path
}

export function formatTime(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
