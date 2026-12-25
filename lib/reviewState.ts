import { SortKey } from '@/lib/cardUtils'

export interface ReviewState {
  search: string
  sortKey: SortKey
  rarity: string
  condition: string
  needsPhoto: boolean
  view: 'table' | 'gallery'
  /** Card ids in the order last listed, so a card's page can step through them. */
  order: string[]
}

export const DEFAULT_REVIEW: ReviewState = {
  search: '', sortKey: 'newest', rarity: '', condition: '', needsPhoto: false, view: 'table', order: [],
}

const KEY = 'review-state'

export function loadReview(): ReviewState {
  try {
    return { ...DEFAULT_REVIEW, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }
  } catch {
    return DEFAULT_REVIEW
  }
}

export function saveReview(state: ReviewState) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Private browsing can block storage; the list still works without it.
  }
}
