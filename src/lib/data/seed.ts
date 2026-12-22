import type { Beach } from './types'

/** 12 demo beaches along the Alexandria waterfront (coastline positions). */
export const SEED_BEACHES: Beach[] = [
  { id: 'beach-01', name: 'Maamoura', latitude: 31.2895, longitude: 30.0285, familyFriendly: true, shallowWater: true },
  { id: 'beach-02', name: 'Mandara', latitude: 31.2845, longitude: 30.0095, familyFriendly: true, shallowWater: true },
  { id: 'beach-03', name: 'Asafra', latitude: 31.2785, longitude: 29.9915, familyFriendly: false, shallowWater: false },
  { id: 'beach-04', name: 'Miami', latitude: 31.2730, longitude: 29.9760, familyFriendly: true, shallowWater: true },
  { id: 'beach-05', name: 'Sidi Bishr', latitude: 31.2640, longitude: 29.9585, familyFriendly: true, shallowWater: true },
  { id: 'beach-06', name: 'Sidi Gaber', latitude: 31.2465, longitude: 29.9430, familyFriendly: false, shallowWater: false },
  { id: 'beach-07', name: 'Stanley', latitude: 31.2348, longitude: 29.9495, familyFriendly: true, shallowWater: false },
  { id: 'beach-08', name: 'Chatby', latitude: 31.2175, longitude: 29.9155, familyFriendly: true, shallowWater: true },
  { id: 'beach-09', name: 'El Geish', latitude: 31.2130, longitude: 29.9010, familyFriendly: false, shallowWater: true },
  { id: 'beach-10', name: 'Cleopatra', latitude: 31.2210, longitude: 29.9335, familyFriendly: true, shallowWater: false },
  { id: 'beach-11', name: 'El Anfushi', latitude: 31.2075, longitude: 29.8840, familyFriendly: false, shallowWater: false },
  { id: 'beach-12', name: 'El Mina', latitude: 31.2020, longitude: 29.8690, familyFriendly: false, shallowWater: false },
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
