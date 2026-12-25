import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchOfficialImage, parseCardNumber, pickOfficialCard, TcgCard } from '@/lib/pokemon-tcg'

const card = (name: string, number: string, id: string, setName: string, printedTotal: number): TcgCard => ({
  name, number, set: { id, name: setName, printedTotal }, images: { large: `${id}/${number}` },
})

const detectiveMagikarp = card('Magikarp', '8', 'det1', 'Detective Pikachu', 18)
const promoLucario = card('Lucario VSTAR', 'SWSH291', 'swshp', 'SWSH Black Star Promos', 307)

afterEach(() => vi.unstubAllGlobals())

describe('pickOfficialCard', () => {
  it('rejects a same-name card from another set', () => {
    expect(pickOfficialCard([detectiveMagikarp], 'Evolutions', '33/108')).toBeNull()
  })
  it('rejects the right number from the wrong set', () => {
    expect(pickOfficialCard([card('X', '8', 'a', 'Other', 200)], 'Evolutions', '8/108')).toBeNull()
  })
  it('matches on number and printed total despite leading zeros or a misread set name', () => {
    const c = card('Houndoom V', '21', 'swsh3', 'Darkness Ablaze', 189)
    expect(pickOfficialCard([c], 'Wrong Set', '021/189')).toBe(c)
  })
  it('matches prefixed promos whatever the set is called', () => {
    expect(pickOfficialCard([promoLucario], 'Sword & Shield Promo', 'SWSH291')).toBe(promoLucario)
  })
  it('matches SVP promos by set id', () => {
    const c = card('Annihilape ex', '32', 'svp', 'Scarlet & Violet Black Star Promos', 200)
    expect(pickOfficialCard([card('Annihilape ex', '32', 'sv1', 'SV', 198), c], '', 'SVP 032')).toBe(c)
  })
  it('gives up without a number', () => {
    expect(pickOfficialCard([detectiveMagikarp], 'Detective Pikachu', null)).toBeNull()
    expect(parseCardNumber('SWSH158-SWSH161')).toBeNull()
  })
})

describe('fetchOfficialImage', () => {
  it('retries after a server error', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 502 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [promoLucario] }) })
    vi.stubGlobal('fetch', fetchMock)
    expect(await fetchOfficialImage('Lucario VSTAR', 'Promo', 'SWSH291')).toBe('swshp/SWSH291')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
  it('skips the English-only API for foreign cards', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    expect(await fetchOfficialImage('Mantine', 'x', '7/62', 'Japanese')).toBeNull()
    expect(await fetchOfficialImage('Mantine (タマンタ)', 'x', '7/62', 'English')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
