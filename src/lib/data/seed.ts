import type { Beach } from './types'

/** 12 demo beaches along the Alexandria coast. */
export const SEED_BEACHES: Beach[] = [
  { id: 'beach-01', name: 'Maamoura', latitude: 31.2782, longitude: 29.9254, familyFriendly: true, shallowWater: true },
  { id: 'beach-02', name: 'Mandara', latitude: 31.2675, longitude: 29.9307, familyFriendly: true, shallowWater: true },
  { id: 'beach-03', name: 'Asafra', latitude: 31.2560, longitude: 29.9381, familyFriendly: false, shallowWater: false },
  { id: 'beach-04', name: 'Miami', latitude: 31.2457, longitude: 29.9453, familyFriendly: true, shallowWater: true },
  { id: 'beach-05', name: 'Sidi Bishr', latitude: 31.2301, longitude: 29.9555, familyFriendly: true, shallowWater: true },
  { id: 'beach-06', name: 'Sidi Gaber', latitude: 31.2184, longitude: 29.9650, familyFriendly: false, shallowWater: false },
  { id: 'beach-07', name: 'Stanley', latitude: 31.2072, longitude: 29.9724, familyFriendly: true, shallowWater: false },
  { id: 'beach-08', name: 'Chatby', latitude: 31.2003, longitude: 29.9802, familyFriendly: true, shallowWater: true },
  { id: 'beach-09', name: 'El Geish', latitude: 31.1951, longitude: 29.9886, familyFriendly: false, shallowWater: true },
  { id: 'beach-10', name: 'Cleopatra', latitude: 31.1900, longitude: 29.9953, familyFriendly: true, shallowWater: false },
  { id: 'beach-11', name: 'El Anfushi', latitude: 31.1834, longitude: 30.0051, familyFriendly: false, shallowWater: false },
  { id: 'beach-12', name: 'El Mina', latitude: 31.1780, longitude: 30.0152, familyFriendly: false, shallowWater: false },
]

export const SPOT_TYPES = ['ROW', 'UMBRELLA'] as const
export const SPOTS_PER_BEACH = { ROW: 6, UMBRELLA: 3 } as const

export function spotsForBeach(beachId: string) {
  const spots: { code: string; type: 'ROW' | 'UMBRELLA' }[] = []
  for (let i = 1; i <= SPOTS_PER_BEACH.ROW; i++) {
    spots.push({ code: `${beachId}-R${i}`, type: 'ROW' })
  }
  for (let i = 1; i <= SPOTS_PER_BEACH.UMBRELLA; i++) {
    spots.push({ code: `${beachId}-U${i}`, type: 'UMBRELLA' })
  }
  return spots
}

export const REWARD_COSTS = { FREE_DRINK: 100, TOWEL_KIT: 150 } as const

/** Default demo visitor. Shared account keeps judge onboarding frictionless. */
export const DEMO_USER_ID = 'demo-visitor'
