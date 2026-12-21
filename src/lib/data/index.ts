import { isSupabaseConfigured } from '@/lib/supabase/client'
import { LocalDemoRepository } from './local'
import type { DataRepository } from './repository'
import { SupabaseRepository } from './supabase'

let local: LocalDemoRepository | null = null
let cloud: SupabaseRepository | null = null

/**
 * Cloud by default when Supabase env vars exist, otherwise local demo.
 * `?demo=1` on any API call forces the local store even in cloud mode.
 */
export function getRepository(demo = false): DataRepository {
  if (demo || !isSupabaseConfigured()) {
    if (!local) local = new LocalDemoRepository()
    return local
  }
  if (!cloud) cloud = new SupabaseRepository()
  return cloud
}

export function isDemoMode(demo = false) {
  return demo || !isSupabaseConfigured()
}

export function demoFlagFromUrl(url: string) {
  return new URL(url).searchParams.get('demo') === '1'
}

export type { DataRepository } from './repository'
