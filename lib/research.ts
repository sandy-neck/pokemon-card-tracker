import { Card } from '@/lib/types'

const NON_LATIN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]+/g

type Searchable = Pick<Card, 'name' | 'card_number' | 'language' | 'original_name'>

export function searchTerms(card: Searchable): string {
  const name = card.name.replace(NON_LATIN, ' ').replace(/[()"]/g, ' ')
  const isJapanese = card.language === 'Japanese' || /[\u3040-\u30ff]/.test(card.name)
  const language = isJapanese ? 'Japanese' : card.language && card.language !== 'English' ? card.language : ''
  return [name, card.card_number, language].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
}

export function researchLinks(card: Searchable): { label: string; note: string; url: string }[] {
  const q = encodeURIComponent(searchTerms(card))
  return [
    { label: 'eBay', note: 'Recently sold', url: `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent('Pokemon ')}${q}&LH_Sold=1&LH_Complete=1` },
    { label: 'TCGplayer', note: 'Current listings', url: `https://www.tcgplayer.com/search/pokemon/product?q=${q}` },
    { label: 'PriceCharting', note: 'Price history', url: `https://www.pricecharting.com/search-products?type=prices&q=${encodeURIComponent('Pokemon ')}${q}` },
  ]
}
