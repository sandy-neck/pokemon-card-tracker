/**
 * Claude sometimes wraps JSON responses in markdown code fences despite being told not to.
 * Strip those before parsing.
 */
export function parseJsonResponse(text: string): Record<string, unknown> {
  const cleaned = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
  return JSON.parse(cleaned)
}

/**
 * Coerce a value estimate to a plain number, tolerating stray currency symbols or
 * thousands separators (e.g. "$3.85", "1,200") that an LLM might emit despite
 * being asked for a bare number.
 */
export function toUsd(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value === 'string') {
    const n = Number(value.replace(/[^0-9.-]/g, ''))
    return Number.isFinite(n) ? n : 0
  }
  return 0
}
