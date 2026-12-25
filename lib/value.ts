import { PriceSnapshot } from '@/lib/types'

export const SET_BY_HAND = 'Set by hand'

/** Returns null unless the text is a plain price above zero, such as "3.85" or "$1,200". */
export function parsePrice(text: string): number | null {
  const cleaned = text.trim().replace(/^\$\s*/, '')
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d{1,2})?$/.test(cleaned)) return null
  const value = Number(cleaned.replace(/,/g, ''))
  return value > 0 && value < 1_000_000 ? value : null
}

/** Ids of cards whose most recent price was typed in. Expects snapshots oldest first. */
export function handPricedCards(snapshots: PriceSnapshot[]): Set<string> {
  const ids = new Set<string>()
  for (const s of snapshots) {
    if (s.notes === SET_BY_HAND) ids.add(s.card_id)
    else ids.delete(s.card_id)
  }
  return ids
}
