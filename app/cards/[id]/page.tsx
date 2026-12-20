'use client'

export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { Card, PriceSnapshot } from '@/lib/types'
import PriceChart from '@/components/PriceChart'

function conditionBadge(condition: string | null) {
  if (!condition) return 'bg-zinc-700 text-zinc-400'
  const c = condition.toLowerCase()
  if (c.includes('mint')) return 'bg-green-900/60 text-green-400'
  if (c.includes('lightly')) return 'bg-yellow-900/60 text-yellow-400'
  if (c.includes('moderately')) return 'bg-orange-900/60 text-orange-400'
  return 'bg-red-900/60 text-red-400'
}

const CARD_TYPES = ['Pokemon', 'Trainer', 'Energy']
const POKEMON_TYPES = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Dragon', 'Fairy', 'Colorless', '']
const CONDITIONS = ['Mint', 'Near Mint', 'Lightly Played', 'Moderately Played', 'Heavily Played', 'Damaged']

type EditForm = {
  name: string
  set_name: string
  card_number: string
  rarity: string
  hp: string
  card_type: string
  pokemon_type: string
  condition: string
  condition_notes: string
  language: string
  original_name: string
}

function toEditForm(card: Card): EditForm {
  return {
    name: card.name ?? '',
    set_name: card.set_name ?? '',
    card_number: card.card_number ?? '',
    rarity: card.rarity ?? '',
    hp: card.hp ?? '',
    card_type: card.card_type ?? '',
    pokemon_type: card.pokemon_type ?? '',
    condition: card.condition ?? '',
    condition_notes: card.condition_notes ?? '',
    language: card.language ?? 'English',
    original_name: card.original_name ?? '',
  }
}

export default function CardDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [card, setCard] = useState<Card | null>(null)
  const [snapshots, setSnapshots] = useState<PriceSnapshot[]>([])
  const [loading, setLoading] = useState(true)
  const [revaluing, setRevaluing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<EditForm | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  const loadCard = useCallback(async () => {
    const [cardRes, snapshotsRes] = await Promise.all([
      supabase.from('cards').select('*').eq('id', id).single(),
      supabase.from('price_snapshots').select('*').eq('card_id', id).order('created_at', { ascending: true }),
    ])
    if (cardRes.data) setCard(cardRes.data)
    if (snapshotsRes.data) setSnapshots(snapshotsRes.data)
    setLoading(false)
  }, [id])

  useEffect(() => { loadCard() }, [loadCard])

  async function handleRevalue() {
    if (!card) return
    setRevaluing(true)
    setStatusMsg(null)
    try {
      const res = await fetch('/api/revalue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardName: card.name,
          setName: card.set_name,
          cardNumber: card.card_number,
          rarity: card.rarity,
          condition: card.condition,
          language: card.language,
        }),
      })
      const data = await res.json()
      const newValue = Number(data.estimated_value_usd)

      if (newValue > 0) {
        const update: Record<string, unknown> = { current_value: newValue, updated_at: new Date().toISOString() }
        if (data.official_image_url) update.image_url = data.official_image_url

        const { error } = await supabase.from('cards').update(update).eq('id', card.id)
        if (error) throw error
        await supabase.from('price_snapshots').insert({ card_id: card.id, estimated_value: newValue, notes: data.notes })
        setStatusMsg({ type: 'success', text: `Re-valued at $${newValue.toFixed(2)}.` })
      } else {
        setStatusMsg({ type: 'error', text: 'Re-value returned no usable value. Please try again.' })
      }

      await loadCard()
    } catch {
      setStatusMsg({ type: 'error', text: 'Re-value failed. Please try again.' })
    }
    setRevaluing(false)
  }

  function startEdit() {
    if (!card) return
    setForm(toEditForm(card))
    setStatusMsg(null)
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
    setForm(null)
  }

  async function handleSaveEdit() {
    if (!card || !form) return
    setSaving(true)
    setStatusMsg(null)
    try {
      const update = {
        name: form.name,
        set_name: form.set_name || null,
        card_number: form.card_number || null,
        rarity: form.rarity || null,
        hp: form.hp || null,
        card_type: form.card_type || null,
        pokemon_type: form.pokemon_type || null,
        condition: form.condition || null,
        condition_notes: form.condition_notes || null,
        language: form.language || 'English',
        original_name: form.original_name || null,
        updated_at: new Date().toISOString(),
      }
      const { error } = await supabase.from('cards').update(update).eq('id', card.id)
      if (error) throw error
      setStatusMsg({ type: 'success', text: 'Card details updated.' })
      setEditing(false)
      setForm(null)
      await loadCard()
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to save changes. Please try again.' })
    }
    setSaving(false)
  }

  async function handleDelete() {
    if (!card || !confirm(`Remove ${card.name} from your collection?`)) return
    setDeleting(true)

    if (card.image_url?.includes('/card-images/')) {
      const path = card.image_url.split('/card-images/')[1]
      if (path) await supabase.storage.from('card-images').remove([path])
    }

    await supabase.from('cards').delete().eq('id', card.id)
    router.push('/cards')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-amber-400 text-lg">Loading...</p>
      </div>
    )
  }

  if (!card) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-zinc-400">Card not found.</p>
      </div>
    )
  }

  const isTranslated = card.language && card.language !== 'English' && card.original_name

  const details = [
    { label: 'Rarity', value: card.rarity },
    { label: 'Card Type', value: card.card_type },
    { label: 'Pokémon Type', value: card.pokemon_type },
    { label: 'HP', value: card.hp },
    { label: 'Set', value: card.set_name },
    { label: 'Number', value: card.card_number },
    { label: 'Language', value: card.language && card.language !== 'English' ? card.language : null },
    { label: 'Original Name', value: isTranslated ? card.original_name : null },
  ]

  return (
    <div className="max-w-lg mx-auto" style={{ paddingBottom: 'calc(6rem + env(safe-area-inset-bottom))' }}>
      <div className="px-4 pt-6 mb-4">
        <button onClick={() => router.back()} className="text-amber-400 text-sm">
          ← Back
        </button>
      </div>

      {/* Card Image */}
      <div className="px-8 mb-6 flex justify-center">
        {card.image_url ? (
          <Image
            src={card.image_url}
            alt={card.name}
            width={220}
            height={308}
            className="rounded-2xl shadow-2xl shadow-amber-400/10 object-cover"
          />
        ) : (
          <div className="w-52 h-72 bg-zinc-800 rounded-2xl flex items-center justify-center text-6xl">
            🃏
          </div>
        )}
      </div>

      <div className="px-4 space-y-4">
        {statusMsg && (
          <div
            className={`rounded-xl p-3 text-sm border ${
              statusMsg.type === 'error'
                ? 'bg-red-900/30 border-red-800 text-red-400'
                : 'bg-green-900/30 border-green-800 text-green-400'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Name + Value */}
        {!editing && (
          <div>
            <h1 className="text-2xl font-bold text-white">{card.name}</h1>
            {isTranslated && (
              <p className="text-zinc-500 text-sm">{card.original_name} · {card.language}</p>
            )}
            {card.set_name && (
              <p className="text-zinc-400 text-sm">
                {card.set_name}{card.card_number ? ` · ${card.card_number}` : ''}
              </p>
            )}
          </div>
        )}

        {/* Value Card */}
        <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
          <p className="text-zinc-400 text-sm mb-1">Estimated Value</p>
          <p className="text-3xl font-bold text-amber-400">${(Number(card.current_value) || 0).toFixed(2)}</p>
          <button
            onClick={handleRevalue}
            disabled={revaluing}
            className="mt-3 w-full py-2 rounded-xl bg-amber-400/10 text-amber-400 text-sm font-medium border border-amber-400/20 hover:bg-amber-400/20 transition-colors disabled:opacity-40"
          >
            {revaluing ? '⏳ Re-valuing...' : '🔄 Re-value Card'}
          </button>
        </div>

        {/* Details / Edit Form */}
        <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-white font-semibold">Card Details</h2>
            {!editing && (
              <button onClick={startEdit} className="text-amber-400 text-sm">
                ✏️ Edit
              </button>
            )}
          </div>

          {editing && form ? (
            <div className="space-y-3">
              <div>
                <label className="text-zinc-400 text-xs">Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 text-xs">Set</label>
                  <input
                    value={form.set_name}
                    onChange={(e) => setForm({ ...form, set_name: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 text-xs">Number</label>
                  <input
                    value={form.card_number}
                    onChange={(e) => setForm({ ...form, card_number: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 text-xs">Rarity</label>
                  <input
                    value={form.rarity}
                    onChange={(e) => setForm({ ...form, rarity: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 text-xs">HP</label>
                  <input
                    value={form.hp}
                    onChange={(e) => setForm({ ...form, hp: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 text-xs">Card Type</label>
                  <select
                    value={form.card_type}
                    onChange={(e) => setForm({ ...form, card_type: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                  >
                    <option value="">—</option>
                    {CARD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 text-xs">Pokémon Type</label>
                  <select
                    value={form.pokemon_type}
                    onChange={(e) => setForm({ ...form, pokemon_type: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                  >
                    {POKEMON_TYPES.map((t) => <option key={t || 'none'} value={t}>{t || '—'}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-zinc-400 text-xs">Condition</label>
                <select
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                >
                  <option value="">—</option>
                  {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-zinc-400 text-xs">Condition Notes</label>
                <textarea
                  value={form.condition_notes}
                  onChange={(e) => setForm({ ...form, condition_notes: e.target.value })}
                  rows={2}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 text-xs">Language</label>
                  <input
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                    placeholder="English"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 text-xs">Original Name</label>
                  <input
                    value={form.original_name}
                    onChange={(e) => setForm({ ...form, original_name: e.target.value })}
                    placeholder="(if not English)"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm mt-1"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  onClick={cancelEdit}
                  disabled={saving}
                  className="flex-1 py-2 rounded-xl border border-zinc-700 text-zinc-300 text-sm font-medium disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={saving}
                  className="flex-[2] py-2 rounded-xl bg-amber-400 text-black text-sm font-bold disabled:opacity-40"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {details.map(({ label, value }) =>
                value ? (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-zinc-400">{label}</span>
                    <span className="text-white">{value}</span>
                  </div>
                ) : null
              )}
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-400">Condition</span>
                <span className={`text-xs px-2 py-1 rounded-full ${conditionBadge(card.condition)}`}>
                  {card.condition || 'Unknown'}
                </span>
              </div>
              {card.condition_notes && (
                <p className="text-zinc-400 text-xs border-t border-zinc-800 pt-3">{card.condition_notes}</p>
              )}
            </>
          )}
        </div>

        {/* Price History */}
        {snapshots.length > 1 && (
          <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
            <h2 className="text-white font-semibold mb-3">Price History</h2>
            <PriceChart data={snapshots} />
          </div>
        )}

        {/* AI Analysis */}
        {(card.ai_description || card.ai_valuation_notes) && (
          <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800 space-y-3">
            <h2 className="text-white font-semibold">AI Analysis</h2>
            {card.ai_description && <p className="text-zinc-400 text-sm">{card.ai_description}</p>}
            {card.ai_valuation_notes && (
              <p className="text-zinc-400 text-sm border-t border-zinc-800 pt-3">{card.ai_valuation_notes}</p>
            )}
          </div>
        )}

        {/* Delete */}
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="w-full py-3 rounded-xl bg-red-900/20 text-red-400 text-sm font-medium border border-red-900/40 hover:bg-red-900/30 transition-colors disabled:opacity-40"
        >
          {deleting ? 'Removing...' : 'Remove from Collection'}
        </button>
      </div>
    </div>
  )
}
