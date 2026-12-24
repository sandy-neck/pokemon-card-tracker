import { Card } from '@/lib/types'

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

export function rarityRank(rarity: string | null): number {
  if (!rarity) return 0
  const r = rarity.toLowerCase()
  if (r.includes('secret')) return 6
  if (r.includes('ultra')) return 5
  if (r.includes('holo')) return 4
  if (r.includes('rare')) return 3
  if (r.includes('uncommon')) return 2
  if (r.includes('common')) return 1
  return 0
}

export function normalizeRarity(rarity: string | null): string {
  if (!rarity) return 'Other'
  const r = rarity.toLowerCase()
  if (r.includes('secret')) return 'Secret Rare'
  if (r.includes('ultra')) return 'Ultra Rare'
  if (r.includes('holo')) return 'Holo Rare'
  if (r.includes('rare')) return 'Rare'
  if (r.includes('uncommon')) return 'Uncommon'
  if (r.includes('common')) return 'Common'
  return 'Other'
}

export type SortKey = 'value_desc' | 'value_asc' | 'name' | 'rarity' | 'newest'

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
    case 'newest':
      return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }
}
