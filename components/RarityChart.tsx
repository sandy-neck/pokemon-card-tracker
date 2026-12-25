import { Card } from '@/lib/types'
import { normalizeRarity, RARITIES } from '@/lib/cardUtils'

const RARITY_COLORS: Record<string, string> = {
  'Common': 'bg-zinc-500',
  'Uncommon': 'bg-green-500',
  'Rare': 'bg-blue-500',
  'Holo Rare': 'bg-purple-500',
  'Ultra Rare': 'bg-amber-400',
  'Secret Rare': 'bg-red-500',
  'Other': 'bg-slate-500',
}

export default function RarityChart({ cards }: { cards: Card[] }) {
  const rows = [...RARITIES]
    .reverse()
    .map((name) => ({ name, count: cards.filter((c) => normalizeRarity(c.rarity) === name).length }))
    .filter((r) => r.count > 0)
  const max = Math.max(...rows.map((r) => r.count))

  return (
    <div>
      <h2 className="text-white font-semibold mb-3">Rarity</h2>
      <div className="space-y-2.5">
        {rows.map(({ name, count }) => (
          <div key={name} className="flex items-center gap-3 text-sm">
            <span className="w-24 text-zinc-400">{name}</span>
            <div className="flex-1 h-2 bg-zinc-800 rounded-full">
              <div className={`h-full rounded-full ${RARITY_COLORS[name]}`} style={{ width: `${(count / max) * 100}%` }} />
            </div>
            <span className="w-6 text-right text-white tabular-nums">{count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
