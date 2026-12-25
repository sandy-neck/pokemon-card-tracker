export interface TcgCard {
  name: string
  number: string
  set: { id: string; name: string; printedTotal?: number }
  images?: { large?: string; small?: string }
}

// Promo series whose printed prefix ("SVP 032") is the set id, not part of the API's card number.
const SET_ID_PREFIXES = ['SVP', 'MEP']

const NON_LATIN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function parseCardNumber(cardNumber?: string | null) {
  const [printed, total] = (cardNumber ?? '').split('/')
  const m = printed.trim().match(/^([A-Za-z]*)[\s-]*(?:EN[\s-]*)?0*(\d+)$/)
  if (!m) return null
  const prefix = m[1].toUpperCase()
  const setId = SET_ID_PREFIXES.includes(prefix) ? prefix.toLowerCase() : null
  const totalDigits = total?.match(/\d+/)?.[0]
  return {
    prefix: setId ? '' : prefix,
    digits: m[2],
    setId,
    total: totalDigits ? Number(totalDigits) : null,
  }
}

/** Only accepts the exact printing. Same-name cards from other sets have different art and value. */
export function pickOfficialCard(cards: TcgCard[], setName?: string | null, cardNumber?: string | null): TcgCard | null {
  const wanted = parseCardNumber(cardNumber)
  if (!wanted) return null
  const wantedSet = words(setName ?? '')

  return (
    cards.find((c) => {
      const got = parseCardNumber(c.number)
      if (!got || got.prefix !== wanted.prefix || got.digits !== wanted.digits) return false
      if (wanted.setId) return c.set.id === wanted.setId
      if (wanted.total !== null && c.set.printedTotal === wanted.total) return true
      if (wanted.total === null && wanted.prefix) return true
      return wantedSet !== '' && words(c.set.name) === wantedSet
    }) ?? null
  )
}

async function searchCards(q: string): Promise<TcgCard[]> {
  // The API often answers 5xx and then succeeds moments later.
  const deadline = Date.now() + 10_000
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`https://api.pokemontcg.io/v2/cards?q=${encodeURIComponent(q)}&pageSize=20`, {
        signal: AbortSignal.timeout(Math.max(1, deadline - Date.now())),
      })
      if (res.ok) return (await res.json()).data ?? []
      if (res.status < 500) return []
    } catch {
      return []
    }
    await new Promise((r) => setTimeout(r, 600))
  }
  return []
}

export async function fetchOfficialImage(
  name: string,
  setName?: string | null,
  cardNumber?: string | null,
  language?: string | null
): Promise<string | null> {
  // The API only has English printings.
  if ((language && language !== 'English') || !name || NON_LATIN.test(name)) return null

  const number = parseCardNumber(cardNumber)
  if (!number) return null

  const cleanName = name.replace(/\(.*?\)/g, '').replace(/"/g, '').trim()
  const names = Array.from(new Set([cleanName, cleanName.replace(/ (GX|EX)$/, '-$1')]))
  const numbers = Array.from(
    new Set([number.prefix + number.digits, number.prefix + number.digits.padStart(3, '0'), number.prefix + number.digits.padStart(2, '0')])
  )
  const q = `(${names.map((n) => `name:"${n}"`).join(' OR ')}) (${numbers.map((n) => `number:${n}`).join(' OR ')})`

  const match = pickOfficialCard(await searchCards(q), setName, cardNumber)
  return match?.images?.large || match?.images?.small || null
}
