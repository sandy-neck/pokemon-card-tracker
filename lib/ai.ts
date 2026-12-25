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

export function describeAiError(error: unknown): { message: string; status: number } {
  const text = error instanceof Error ? error.message : String(error)
  if (/credit balance/i.test(text)) {
    return { message: 'The AI credit has run out. Top it up in the Anthropic Console, then try again.', status: 402 }
  }
  const status = (error as { status?: number } | null)?.status
  if (status === 429 || (status !== undefined && status >= 500)) {
    return { message: 'The AI service is busy. Please try again in a minute.', status: 503 }
  }
  return { message: 'The AI could not value this card. Please try again.', status: 500 }
}
