'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Card } from '@/lib/types'
import LoadError from '@/components/LoadError'
import CardImage from '@/components/CardImage'
import { useRefreshOnFocus } from '@/lib/useRefreshOnFocus'
import CardTable from '@/components/CardTable'
import { DEFAULT_REVIEW, loadReview, ReviewState, saveReview } from '@/lib/reviewState'
import { conditionBadge, conditionScore, normalizeRarity, RARITIES, sortCards, SORT_OPTIONS } from '@/lib/cardUtils'

const SELECT = 'h-11 bg-zinc-900 border border-zinc-800 rounded-xl px-3 text-zinc-300'

export default function CardsPage() {
  const [cards, setCards] = useState<Card[]>([])
  const [review, setReview] = useState<ReviewState>(DEFAULT_REVIEW)
  const { search, sortKey, rarity, condition, needsPhoto, view } = review
  const update = (change: Partial<ReviewState>) => setReview((r) => ({ ...r, ...change }))
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const loadCards = useCallback(() => {
    supabase
      .from('cards')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (data) setCards(data)
        setFailed(!!error)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    setReview(loadReview())
    loadCards()
  }, [loadCards])
  useRefreshOnFocus(loadCards)

  const filtered = sortCards(
    cards.filter(
      (c) =>
        (!rarity || normalizeRarity(c.rarity) === rarity) &&
        (!condition || c.condition === condition) &&
        (!needsPhoto || !c.image_url) &&
        (c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.set_name || '').toLowerCase().includes(search.toLowerCase()) ||
        (c.original_name || '').toLowerCase().includes(search.toLowerCase()))
    ),
    sortKey
  )
  const filtering = !!(rarity || condition || needsPhoto)
  const filteredValue = filtered.reduce((sum, c) => sum + (Number(c.current_value) || 0), 0)
  const order = filtered.map((c) => c.id).join()

  useEffect(() => {
    if (!loading) saveReview({ ...review, order: order ? order.split(',') : [] })
  }, [review, order, loading])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-amber-400 text-lg">Loading...</p>
      </div>
    )
  }

  if (failed && cards.length === 0) return <LoadError />

  return (
    <div className="px-4 pt-6 max-w-lg mx-auto md:px-8 md:max-w-7xl" style={{ paddingBottom: 'calc(6rem + env(safe-area-inset-bottom))' }}>
      <div className="flex items-baseline justify-between mb-4">
        <h1 className="text-2xl font-bold text-white">My Cards</h1>
        <p className="text-zinc-400 text-sm">{filtered.length} card{filtered.length !== 1 ? 's' : ''} · ${filteredValue.toFixed(2)}</p>
      </div>

      <input
        type="search"
        aria-label="Search cards"
        placeholder="Search by name or set..."
        value={search}
        onChange={(e) => update({ search: e.target.value })}
        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-400 mb-3 focus:outline-none focus:border-amber-400 transition-colors"
      />

      <div className={`flex gap-2 overflow-x-auto mb-4 pb-1 ${view === 'table' ? 'md:hidden' : ''}`}>
        {SORT_OPTIONS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => update({ sortKey: key })}
            className={`px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              sortKey === key
                ? 'bg-amber-400 text-black'
                : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={`gap-3 mb-4 text-sm items-center flex-wrap ${filtering ? 'flex' : 'hidden md:flex'}`}>
        <select aria-label="Rarity" value={rarity} onChange={(e) => update({ rarity: e.target.value })} className={SELECT}>
          <option value="">Any rarity</option>
          {[...RARITIES].reverse().filter((r) => cards.some((c) => normalizeRarity(c.rarity) === r)).map((r) => <option key={r}>{r}</option>)}
        </select>
        <select aria-label="Condition" value={condition} onChange={(e) => update({ condition: e.target.value })} className={SELECT}>
          <option value="">Any condition</option>
          {Array.from(new Set(cards.map((c) => c.condition).filter((c): c is string => !!c))).sort((a, b) => conditionScore(b) - conditionScore(a)).map((c) => <option key={c}>{c}</option>)}
        </select>
        <button aria-pressed={needsPhoto} onClick={() => update({ needsPhoto: !needsPhoto })} className={`h-11 px-4 rounded-xl border ${needsPhoto ? 'border-amber-400 text-amber-400' : 'border-zinc-800 bg-zinc-900 text-zinc-300'}`}>
          Needs photo
        </button>
        {filtering && (
          <button onClick={() => update({ rarity: '', condition: '', needsPhoto: false })} className="h-11 px-2 text-amber-400">Clear filters</button>
        )}
        <div className="hidden md:flex ml-auto rounded-xl border border-zinc-800 overflow-hidden">
          {(['table', 'gallery'] as const).map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => update({ view: v })} className={`h-11 px-4 capitalize ${view === v ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'}`}>{v}</button>
          ))}
        </div>
      </div>

      {view === 'table' && filtered.length > 0 && (
        <div className="hidden md:block">
          <CardTable cards={filtered} sortKey={sortKey} onSort={(key) => update({ sortKey: key })} />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-zinc-400 text-sm">
            {cards.length === 0 ? 'No cards yet — scan one to get started!' : 'No cards match.'}
          </p>
          {cards.length === 0 && (
            <Link href="/scan" className="inline-block mt-4 bg-amber-400 text-black font-bold px-6 py-3 rounded-xl text-sm">
              Scan a Card
            </Link>
          )}
        </div>
      ) : (
        <div className={`grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-6 md:gap-4 ${view === 'table' ? 'md:hidden' : 'md:grid-cols-3'}`}>
          {filtered.map((card) => (
            <Link key={card.id} href={`/cards/${card.id}`}>
              <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden hover:border-zinc-600 transition-colors">
                <CardImage card={card} width={240} className="w-full" />
                <div className="p-3">
                  <div className="flex items-center gap-1.5">
                    <p className="text-white font-medium text-sm truncate">{card.name}</p>
                    {card.language && card.language !== 'English' && (
                      <span className="text-[10px] text-zinc-400 border border-zinc-700 rounded px-1 flex-shrink-0">
                        {card.language.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-400 text-xs truncate mb-2">{card.set_name || 'Unknown Set'}</p>
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full truncate ${conditionBadge(card.condition)}`}>
                      {card.condition?.replace(' Played', '') ?? 'Ungraded'}
                    </span>
                    <span className="text-amber-400 text-sm font-semibold whitespace-nowrap">
                      ${(Number(card.current_value) || 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
