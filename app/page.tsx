'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Card, PriceSnapshot } from '@/lib/types'
import PortfolioChart from '@/components/PortfolioChart'
import Podium from '@/components/Podium'
import RarityChart from '@/components/RarityChart'
import Milestones from '@/components/Milestones'
import CardImage from '@/components/CardImage'
import LoadError from '@/components/LoadError'
import { CameraIcon, RefreshIcon } from '@/components/Icons'
import { useRefreshOnFocus } from '@/lib/useRefreshOnFocus'
import { handPricedCards } from '@/lib/value'
import { conditionScore, normalizeRarity, rarityRank, valueHistory } from '@/lib/cardUtils'

// ── helpers ──────────────────────────────────────────────────────────────────

function weeksStar(cards: Card[]): Card | null {
  if (cards.length === 0) return null
  const top10 = [...cards]
    .sort((a, b) => (Number(b.current_value) || 0) - (Number(a.current_value) || 0))
    .slice(0, Math.min(10, cards.length))
  const week = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000))
  return top10[week % top10.length]
}

// ── component ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [cards, setCards] = useState<Card[]>([])
  const [priceSnaps, setPriceSnaps] = useState<PriceSnapshot[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const revaluing = progress !== null

  const loadData = useCallback(async () => {
    const [cardsRes, priceRes] = await Promise.all([
      supabase.from('cards').select('*').order('created_at', { ascending: false }),
      supabase.from('price_snapshots').select('*').order('created_at', { ascending: false }).limit(1000),
    ])
    if (cardsRes.data) setCards(cardsRes.data)
    if (priceRes.data) setPriceSnaps(priceRes.data.reverse())
    setFailed(!!cardsRes.error)
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])
  useRefreshOnFocus(loadData)

  const totalValue = cards.reduce((sum, c) => sum + (Number(c.current_value) || 0), 0)
  const avgValue = cards.length > 0 ? totalValue / cards.length : 0
  const rarestCard = [...cards].sort((a, b) => rarityRank(b.rarity) - rarityRank(a.rarity))[0]
  const star = weeksStar(cards)
  const history = valueHistory(priceSnaps)

  // Biggest movers — compare last two price snapshots per card
  const snapsByCard: Record<string, PriceSnapshot[]> = {}
  priceSnaps.forEach((s) => {
    if (!snapsByCard[s.card_id]) snapsByCard[s.card_id] = []
    snapsByCard[s.card_id].push(s)
  })
  const movers = cards
    .filter((c) => (snapsByCard[c.id]?.length ?? 0) >= 2)
    .map((c) => {
      const snaps = snapsByCard[c.id]
      const prev = Number(snaps[snaps.length - 2].estimated_value)
      const curr = Number(snaps[snaps.length - 1].estimated_value)
      const change = curr - prev
      const pct = prev > 0 ? (change / prev) * 100 : 0
      return { card: c, change, pct }
    })
    .filter((m) => m.change !== 0)
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
    .slice(0, 5)

  // Condition health
  const avgHealth = cards.length > 0
    ? cards.reduce((sum, c) => sum + conditionScore(c.condition), 0) / cards.length
    : 0
  const healthColor = avgHealth >= 80 ? 'bg-green-500' : avgHealth >= 55 ? 'bg-yellow-400' : 'bg-red-500'
  const healthLabel = avgHealth >= 80 ? 'Excellent' : avgHealth >= 55 ? 'Good' : 'Needs Care'

  async function handleRevalueAll() {
    const keep = handPricedCards(priceSnaps)
    const toValue = cards.filter((c) => !keep.has(c.id))
    const kept = cards.length - toValue.length
    const keptNote = kept > 0 ? ` ${kept} priced by hand ${kept === 1 ? 'is' : 'are'} left alone.` : ''
    if (toValue.length === 0) {
      setStatusMsg({ type: 'success', text: 'Every card was priced by hand, so there is nothing to re-value.' })
      return
    }
    if (!confirm(`Re-value ${toValue.length} card${toValue.length !== 1 ? 's' : ''}?${keptNote} This uses AI credit and takes a few minutes. Keep the app open.`)) return
    setStatusMsg(null)
    let total = cards.filter((c) => keep.has(c.id)).reduce((sum, c) => sum + (Number(c.current_value) || 0), 0)
    let updated = 0
    let stopReason: string | null = null

    for (let i = 0; i < toValue.length; i++) {
      const card = toValue[i]
      setProgress(`${i + 1} of ${toValue.length}`)
      let value = Number(card.current_value) || 0
      try {
        const res: Response | null = stopReason ? null : await fetch('/api/revalue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cardName: card.name, setName: card.set_name, cardNumber: card.card_number, rarity: card.rarity, condition: card.condition, language: card.language }),
        })
        const data: { estimated_value_usd?: number; notes?: string; error?: string } | null = res ? await res.json() : null
        if (res?.status === 402) stopReason = data?.error ?? 'The AI credit has run out.'
        const newValue = Number(data?.estimated_value_usd)
        if (newValue > 0) {
          const { error } = await supabase.from('cards').update({ current_value: newValue, ai_valuation_notes: data?.notes ?? card.ai_valuation_notes, updated_at: new Date().toISOString() }).eq('id', card.id)
          if (error) throw error
          await supabase.from('price_snapshots').insert({ card_id: card.id, estimated_value: newValue, notes: data?.notes })
          value = newValue
          updated++
        }
      } catch {
        // Keep this card's previous value and carry on with the rest.
      }
      total += value
    }

    if (updated > 0) {
      await supabase.from('portfolio_snapshots').insert({ total_value: total, card_count: cards.length })
      await loadData()
    }
    const missed = toValue.length - updated
    setStatusMsg(
      missed === 0
        ? { type: 'success', text: `Re-valued ${updated} card${updated !== 1 ? 's' : ''}.${keptNote}` }
        : { type: 'error', text: `${updated} of ${toValue.length} cards re-valued. ${stopReason ?? 'The rest kept their old values.'}` }
    )
    setProgress(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-amber-400 text-lg">Loading...</p>
      </div>
    )
  }

  if (failed && cards.length === 0) return <LoadError />

  // ── empty state ──────────────────────────────────────────────────────────
  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center">
        <CameraIcon className="w-14 h-14 mb-4 text-amber-400" />
        <p className="text-white font-bold text-2xl mb-2">Welcome to PokéTracker!</p>
        <p className="text-zinc-400 text-sm mb-8">Scan your first card to start building your collection</p>
        <Link href="/scan" className="bg-amber-400 text-black font-bold px-8 py-4 rounded-2xl text-lg">
          Scan First Card
        </Link>
      </div>
    )
  }

  // ── main dashboard ────────────────────────────────────────────────────────
  return (
    <div className="px-4 pt-6 max-w-lg mx-auto space-y-4 md:px-8 lg:max-w-6xl" style={{ paddingBottom: 'calc(6rem + env(safe-area-inset-bottom))' }}>

      <div>
        <h1 className="text-2xl font-bold text-white">PokéTracker</h1>
        <p className="text-zinc-400 text-sm">{cards.length} card{cards.length !== 1 ? 's' : ''} in collection</p>
      </div>

      {statusMsg && (
        <div className={`rounded-xl p-3 text-sm border ${
          statusMsg.type === 'error' ? 'bg-red-900/30 border-red-800 text-red-400' : 'bg-green-900/30 border-green-800 text-green-400'
        }`}>
          {statusMsg.text}
        </div>
      )}

      <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
      <div className="space-y-4 lg:space-y-6">

      {/* Total Value */}
      <div className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
        <p className="text-zinc-400 text-sm mb-1">Collection value</p>
        <p className="text-4xl font-bold text-amber-400 tabular-nums">${totalValue.toFixed(2)}</p>
        {history.length > 1 && <div className="mt-4"><PortfolioChart data={history} /></div>}
        <button
          onClick={handleRevalueAll}
          disabled={revaluing}
          className="mt-4 w-full py-3 rounded-xl flex items-center justify-center gap-2 bg-amber-400/10 text-amber-400 text-sm font-medium border border-amber-400/20 hover:bg-amber-400/20 transition-colors disabled:opacity-60"
        >
          <RefreshIcon className={`w-4 h-4 ${revaluing ? 'animate-spin' : ''}`} />
          {revaluing ? `Re-valuing ${progress}...` : 'Re-value All Cards'}
        </button>
        <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-zinc-800">
          {[
            ['Average card', `$${avgValue.toFixed(2)}`],
            ['Rarest', normalizeRarity(rarestCard?.rarity ?? null)],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-zinc-400 text-xs">{label}</p>
              <p className="text-white font-semibold">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* This Week's Star */}
      {star && (
        <Link href={`/cards/${star.id}`} className="block bg-gradient-to-br from-amber-400/20 to-zinc-900 rounded-2xl p-4 border border-amber-400/30">
          <p className="text-amber-400 text-sm font-semibold mb-3">This week&apos;s star</p>
          <div className="flex items-center gap-4">
            <CardImage card={star} width={72} className="w-[72px] rounded-lg" />
            <div className="min-w-0">
              <p className="text-white font-bold text-lg truncate">{star.name}</p>
              <p className="text-zinc-400 text-sm truncate">{star.set_name || 'Unknown Set'}</p>
              <p className="text-amber-400 font-bold text-xl mt-1">${(Number(star.current_value) || 0).toFixed(2)}</p>
            </div>
          </div>
        </Link>
      )}

      {/* Top 3 Podium */}
      {cards.length >= 2 && (
        <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
          <Podium cards={cards} />
        </div>
      )}

      {/* Biggest Movers */}
      {movers.length > 0 && (
        <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
          <h2 className="text-white font-semibold mb-3">Biggest Movers</h2>
          <div className="space-y-3">
            {movers.map(({ card, change, pct }) => (
              <Link key={card.id} href={`/cards/${card.id}`} className="block">
                <div className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                  <CardImage card={card} width={36} className="w-9 rounded" />
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{card.name}</p>
                    <p className="text-zinc-400 text-xs">{card.set_name}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`text-sm font-bold ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}
                    </p>
                    <p className={`text-xs ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {pct >= 0 ? '+' : ''}{pct.toFixed(1)}%
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      </div>
      <div className="space-y-4 lg:space-y-6">

      {/* Rarity Breakdown */}
      <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
        <RarityChart cards={cards} />
      </div>

      {/* Condition Health */}
      <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-white font-semibold">Collection Health</h2>
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${
            avgHealth >= 80 ? 'bg-green-900/50 text-green-400' :
            avgHealth >= 55 ? 'bg-yellow-900/50 text-yellow-400' :
            'bg-red-900/50 text-red-400'
          }`}>{healthLabel}</span>
        </div>
        <div className="h-3 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${healthColor}`}
            style={{ width: `${avgHealth}%` }}
          />
        </div>
        <p className="text-zinc-400 text-xs mt-2">
          Based on condition grades across all {cards.length} cards
        </p>
      </div>

      {/* Milestones */}
      <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
        <Milestones cards={cards} totalValue={totalValue} />
      </div>

      {/* Recent Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-white font-semibold">Recent Cards</h2>
          <Link href="/cards" className="text-amber-400 text-sm py-1">See all</Link>
        </div>
        <div className="space-y-3">
          {cards.slice(0, 3).map((card) => (
            <Link key={card.id} href={`/cards/${card.id}`} className="block">
              <div className="bg-zinc-900 rounded-xl p-3 border border-zinc-800 flex items-center gap-3 hover:border-zinc-600 transition-colors">
                <CardImage card={card} width={48} className="w-12 rounded-lg" />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{card.name}</p>
                  <p className="text-zinc-400 text-xs truncate">{card.set_name || 'Unknown Set'}</p>
                  <p className="text-zinc-400 text-xs mt-0.5">{card.condition || 'Ungraded'}</p>
                </div>
                <p className="text-amber-400 font-semibold text-sm whitespace-nowrap">
                  ${(Number(card.current_value) || 0).toFixed(2)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      </div>
      </div>
    </div>
  )
}
