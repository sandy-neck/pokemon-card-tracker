import { Card, PriceSnapshot } from '@/lib/types'

export function conditionBadge(condition: string | null): string {
  if (!condition) return 'bg-zinc-700 text-zinc-400'
  const c = condition.toLowerCase()
  if (c.includes('mint')) return 'bg-green-900/60 text-green-400'
  if (c.includes('lightly')) return 'bg-yellow-900/60 text-yellow-400'
  if (c.includes('moderately')) return 'bg-orange-900/60 text-orange-400'
  return 'bg-red-900/60 text-red-400'
}

export function conditionScore(condition: string | null): number {
  if (!condition) return 50
  const c = condition.toLowerCase()
  if (c.includes('mint')) return 100
  if (c.includes('lightly')) return 70
  if (c.includes('moderately')) return 45
  if (c.includes('heavily')) return 20
  if (c.includes('damaged')) return 5
  return 50
}

export const RARITIES = ['Other', 'Common', 'Uncommon', 'Rare', 'Holo Rare', 'Ultra Rare', 'Secret Rare']

export function normalizeRarity(rarity: string | null): string {
  if (!rarity) return 'Other'
  const r = rarity.toLowerCase()
  if (/secret|hyper|rainbow|special illustration|special art/.test(r)) return 'Secret Rare'
  if (/ultra|double|illustration|art rare|vmax|vstar/.test(r)) return 'Ultra Rare'
  if (r.includes('holo')) return 'Holo Rare'
  if (r.includes('rare')) return 'Rare'
  if (r.includes('uncommon')) return 'Uncommon'
  if (r.includes('common')) return 'Common'
  return 'Other'
}

export function rarityRank(rarity: string | null): number {
  return RARITIES.indexOf(normalizeRarity(rarity))
}

/** Collection value at the end of each day, carrying each card's last known price forward. */
export function valueHistory(snapshots: PriceSnapshot[]): { date: string; value: number }[] {
  const sorted = [...snapshots].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const latest = new Map<string, number>()
  const byDay = new Map<string, number>()
  for (const s of sorted) {
    latest.set(s.card_id, Number(s.estimated_value) || 0)
    let total = 0
    latest.forEach((v) => { total += v })
    byDay.set(new Date(s.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), total)
  }
  return Array.from(byDay, ([date, value]) => ({ date, value }))
}

export type SortKey = 'value_desc' | 'value_asc' | 'name' | 'rarity' | 'newest' | 'set' | 'condition'

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'value_desc', label: 'Value ↓' },
  { key: 'value_asc', label: 'Value ↑' },
  { key: 'name', label: 'Name' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'newest', label: 'Newest' },
]

export function sortCards(cards: Card[], key: SortKey): Card[] {
  const sorted = [...cards]
  switch (key) {
    case 'value_desc':
      return sorted.sort((a, b) => (Number(b.current_value) || 0) - (Number(a.current_value) || 0))
    case 'value_asc':
      return sorted.sort((a, b) => (Number(a.current_value) || 0) - (Number(b.current_value) || 0))
    case 'name':
      return sorted.sort((a, b) => a.name.localeCompare(b.name))
    case 'rarity':
      return sorted.sort((a, b) => rarityRank(b.rarity) - rarityRank(a.rarity))
    case 'set':
      return sorted.sort((a, b) => Number(!a.set_name) - Number(!b.set_name) || (a.set_name ?? '').localeCompare(b.set_name ?? ''))
    case 'condition':
      return sorted.sort((a, b) => conditionScore(b.condition) - conditionScore(a.condition))
    case 'newest':
      return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }
}
