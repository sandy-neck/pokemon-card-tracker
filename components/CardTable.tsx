import Link from 'next/link'
import { useRouter } from 'next/navigation'
import CardImage from '@/components/CardImage'
import { conditionBadge, normalizeRarity, SortKey } from '@/lib/cardUtils'
import { Card } from '@/lib/types'

interface Props {
  cards: Card[]
  sortKey: SortKey
  onSort: (key: SortKey) => void
}

export default function CardTable({ cards, sortKey, onSort }: Props) {
  const router = useRouter()

  function header(label: string, key: SortKey, className = '') {
    const active = sortKey === key || (key === 'value_desc' && sortKey === 'value_asc')
    const next = sortKey === 'value_desc' && key === 'value_desc' ? 'value_asc' : key
    const direction = sortKey === 'value_desc' ? ' ↓' : sortKey === 'value_asc' ? ' ↑' : ''
    return (
      <th aria-sort={active ? (/desc|newest|rarity|condition/.test(sortKey) ? 'descending' : 'ascending') : undefined} className={`font-medium p-0 ${className}`}>
        <button onClick={() => onSort(next)} className={`px-3 py-3 whitespace-nowrap hover:text-white ${active ? 'text-amber-400' : ''}`}>
          {label}{key === 'value_desc' ? direction : ''}
        </button>
      </th>
    )
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900">
      <table className="w-full text-sm">
        <thead className="text-zinc-400 text-left border-b border-zinc-800">
          <tr>
            {header('Card', 'name')}
            {header('Set', 'set')}
            <th className="font-medium px-3 hidden lg:table-cell">Number</th>
            {header('Rarity', 'rarity', 'hidden lg:table-cell')}
            {header('Condition', 'condition')}
            {header('Value', 'value_desc', 'text-right')}
          </tr>
        </thead>
        <tbody>
          {cards.map((card) => (
            <tr key={card.id} onClick={() => router.push(`/cards/${card.id}`)} className="border-b border-zinc-800 last:border-0 cursor-pointer hover:bg-zinc-800/50">
              <td className="p-3">
                <div className="flex items-center gap-3">
                  <CardImage card={card} width={40} className="w-10 rounded" />
                  <Link href={`/cards/${card.id}`} onClick={(e) => e.stopPropagation()} className="text-white font-medium hover:text-amber-400">
                    {card.name}
                  </Link>
                </div>
              </td>
              <td className="p-3 text-zinc-400">{card.set_name || 'Unknown'}</td>
              <td className="p-3 text-zinc-400 whitespace-nowrap hidden lg:table-cell">{card.card_number}</td>
              <td className="p-3 text-zinc-300 whitespace-nowrap hidden lg:table-cell">{normalizeRarity(card.rarity)}</td>
              <td className="p-3">
                <span className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${conditionBadge(card.condition)}`}>{card.condition || 'Ungraded'}</span>
              </td>
              <td className="p-3 text-right text-amber-400 font-semibold tabular-nums">${(Number(card.current_value) || 0).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
