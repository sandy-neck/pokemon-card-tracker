import { describe, expect, it } from 'vitest'
import { parseJsonResponse, toUsd } from '@/lib/ai'

describe('parseJsonResponse', () => {
  it('parses plain JSON', () => {
    expect(parseJsonResponse('{"a": 1}')).toEqual({ a: 1 })
  })

  it('strips ```json fences', () => {
    expect(parseJsonResponse('```json\n{"a": 1}\n```')).toEqual({ a: 1 })
  })

  it('strips bare ``` fences', () => {
    expect(parseJsonResponse('```\n{"a": 1}\n```')).toEqual({ a: 1 })
  })

  it('handles surrounding whitespace', () => {
    expect(parseJsonResponse('  \n{"a": 1}\n  ')).toEqual({ a: 1 })
  })
})

describe('toUsd', () => {
  it('passes through plain numbers', () => {
    expect(toUsd(3.85)).toBe(3.85)
  })

  it('strips a leading dollar sign', () => {
    expect(toUsd('$3.85')).toBe(3.85)
  })

  it('strips thousands separators', () => {
    expect(toUsd('1,200.50')).toBe(1200.5)
  })

  it('falls back to 0 for garbage input', () => {
    expect(toUsd('not a number')).toBe(0)
    expect(toUsd(undefined)).toBe(0)
    expect(toUsd(NaN)).toBe(0)
  })
})
