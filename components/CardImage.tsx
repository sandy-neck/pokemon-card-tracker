import Image from 'next/image'
import { Card } from '@/lib/types'
import { PokeballIcon } from '@/components/Icons'

interface Props {
  card: Card
  width: number
  className?: string
}

export default function CardImage({ card, width, className = '' }: Props) {
  const shape = `aspect-[5/7] flex-shrink-0 ${className}`
  return card.image_url ? (
    <Image src={card.image_url} alt={card.name} width={width} height={Math.round(width * 1.4)} className={`object-cover ${shape}`} />
  ) : (
    <div className={`bg-zinc-800 text-zinc-600 flex items-center justify-center ${shape}`}>
      <PokeballIcon className="w-2/5 h-2/5" />
    </div>
  )
}
