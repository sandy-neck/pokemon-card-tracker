import { describe, expect, it } from 'vitest'
import { describeAiError } from '@/lib/ai'
import { normalizeRarity, valueHistory } from '@/lib/cardUtils'
import tailwind from '@/tailwind.config'

const snap = (card_id: string, estimated_value: number, created_at: string) =>
  ({ id: created_at, card_id, estimated_value, notes: null, created_at })

describe('audit regressions', () => {
  it('names the real problem when AI credit runs out', () => {
    expect(describeAiError(new Error('400 Your credit balance is too low')).status).toBe(402)
    expect(describeAiError(new Error('nope')).status).toBe(500)
  })
  it('ranks modern rarities', () => {
    expect(normalizeRarity('Art Rare (AR)')).toBe('Ultra Rare')
    expect(normalizeRarity('Special Illustration Rare')).toBe('Secret Rare')
    expect(normalizeRarity('Uncommon')).toBe('Uncommon')
  })
  it('carries prices forward in the value history', () => {
    const h = valueHistory([
      snap('a', 5, '2026-01-01T12:00:00Z'),
      snap('b', 3, '2026-01-01T13:00:00Z'),
      snap('a', 7, '2026-01-03T12:00:00Z'),
    ])
    expect(h.map((p) => p.value)).toEqual([8, 10])
  })
  it('scans lib/ for Tailwind classes', () => {
    expect((tailwind.content as string[]).some((g) => g.startsWith('./lib/'))).toBe(true)
  })
})
