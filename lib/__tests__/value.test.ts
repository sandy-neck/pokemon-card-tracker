import { describe, expect, it } from 'vitest'
import { handPricedCards, parsePrice, SET_BY_HAND } from '@/lib/value'

describe('parsePrice', () => {
  it.each([['3.85', 3.85], ['$1,200.50', 1200.5], [' 12 ', 12], ['.75', 0.75]])('accepts %s', (text, value) => {
    expect(parsePrice(text)).toBe(value)
  })
  it.each(['', '0', '-5', 'abc', '3,85', '1.234', '1e9', '99999999', '$', '.'])('rejects "%s"', (text) => {
    expect(parsePrice(text)).toBeNull()
  })
})

describe('handPricedCards', () => {
  it('counts a card only while its latest price was typed in', () => {
    const snap = (card_id: string, notes: string) => ({ id: '', card_id, estimated_value: 1, notes, created_at: '' })
    const ids = handPricedCards([snap('a', SET_BY_HAND), snap('b', SET_BY_HAND), snap('a', 'AI estimate')])
    expect(Array.from(ids)).toEqual(['b'])
  })
})
