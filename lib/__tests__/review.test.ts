import { describe, expect, it } from 'vitest'
import { researchLinks, searchTerms } from '@/lib/research'
import { sortCards } from '@/lib/cardUtils'
import { Card } from '@/lib/types'

const card = (o: Partial<Card>) => ({ name: 'X', set_name: null, card_number: null, condition: null, language: 'English', original_name: null, ...o }) as Card

describe('research links', () => {
  it('searches Japanese cards by English name, marked Japanese even if mislabelled', () => {
    expect(searchTerms(card({ name: 'ネオラント (Lumineon)', card_number: '021/102' }))).toBe('Lumineon 021/102 Japanese')
  })
  it('keeps English cards plain and encodes the query', () => {
    expect(searchTerms(card({ name: 'Pikachu V', card_number: 'SWSH198' }))).toBe('Pikachu V SWSH198')
    expect(researchLinks(card({ name: 'A&B' }))[0].url).toContain('A%26B')
  })
})

describe('table sorting', () => {
  it('sorts by set with missing sets last, and best condition first', () => {
    const cards = [card({ name: '1', condition: 'Damaged' }), card({ name: '2', set_name: 'B', condition: 'Near Mint' }), card({ name: '3', set_name: 'A', condition: 'Lightly Played' })]
    expect(sortCards(cards, 'set').map((c) => c.name)).toEqual(['3', '2', '1'])
    expect(sortCards(cards, 'condition').map((c) => c.name)).toEqual(['2', '3', '1'])
  })
})
