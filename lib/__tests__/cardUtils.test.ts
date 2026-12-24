import { describe, expect, it } from 'vitest'
import { conditionBadge, conditionScore, normalizeRarity, rarityRank, sortCards } from '@/lib/cardUtils'
import { Card } from '@/lib/types'

function makeCard(overrides: Partial<Card>): Card {
  return {
    id: overrides.id ?? Math.random().toString(36),
    name: 'Pikachu',
    set_name: null,
    card_number: null,
    rarity: null,
    hp: null,
    card_type: null,
    pokemon_type: null,
    condition: null,
    condition_notes: null,
    image_url: null,
    ai_description: null,
    ai_valuation_notes: null,
    current_value: 0,
    language: 'English',
    original_name: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  }
}

describe('rarityRank', () => {
  it('ranks secret rare highest and common lowest', () => {
    expect(rarityRank('Secret Rare')).toBeGreaterThan(rarityRank('Ultra Rare'))
    expect(rarityRank('Ultra Rare')).toBeGreaterThan(rarityRank('Holo Rare'))
    expect(rarityRank('Common')).toBeGreaterThan(rarityRank(null))
  })

  it('is case-insensitive and null-safe', () => {
    expect(rarityRank('SECRET rare')).toBe(rarityRank('secret rare'))
    expect(rarityRank(null)).toBe(0)
  })
})

describe('normalizeRarity', () => {
  it('buckets unknown rarities as Other', () => {
    expect(normalizeRarity('Promo')).toBe('Other')
    expect(normalizeRarity(null)).toBe('Other')
  })

  it('matches rarityRank ordering for known tiers', () => {
    expect(normalizeRarity('Secret Rare Holo')).toBe('Secret Rare')
    expect(normalizeRarity('Rare Holo')).toBe('Holo Rare')
  })
})

describe('conditionScore / conditionBadge', () => {
  it('scores Mint highest and Damaged lowest', () => {
    expect(conditionScore('Mint')).toBeGreaterThan(conditionScore('Lightly Played'))
    expect(conditionScore('Lightly Played')).toBeGreaterThan(conditionScore('Damaged'))
  })

  it('falls back to a neutral score/badge for unknown or missing condition', () => {
    expect(conditionScore(null)).toBe(50)
    expect(conditionBadge(null)).toContain('zinc')
  })
})

describe('sortCards', () => {
  const cards = [
    makeCard({ id: 'a', name: 'Bulbasaur', current_value: 5, rarity: 'Common', created_at: '2026-01-01' }),
    makeCard({ id: 'b', name: 'Charizard', current_value: 50, rarity: 'Secret Rare', created_at: '2026-03-01' }),
    makeCard({ id: 'c', name: 'Squirtle', current_value: 1, rarity: 'Uncommon', created_at: '2026-02-01' }),
  ]

  it('sorts by value descending/ascending', () => {
    expect(sortCards(cards, 'value_desc').map((c) => c.id)).toEqual(['b', 'a', 'c'])
    expect(sortCards(cards, 'value_asc').map((c) => c.id)).toEqual(['c', 'a', 'b'])
  })

  it('sorts alphabetically by name', () => {
    expect(sortCards(cards, 'name').map((c) => c.id)).toEqual(['a', 'b', 'c'])
  })

  it('sorts by rarity, rarest first', () => {
    // b = Secret Rare (6), c = Uncommon (2), a = Common (1)
    expect(sortCards(cards, 'rarity').map((c) => c.id)).toEqual(['b', 'c', 'a'])
  })

  it('sorts newest first by created_at', () => {
    expect(sortCards(cards, 'newest').map((c) => c.id)).toEqual(['b', 'c', 'a'])
  })

  it('does not mutate the input array', () => {
    const original = [...cards]
    sortCards(cards, 'value_desc')
    expect(cards).toEqual(original)
  })
})
