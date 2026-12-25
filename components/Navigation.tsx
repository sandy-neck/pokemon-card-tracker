'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CameraIcon, CardsIcon, ChartIcon } from '@/components/Icons'

const links = [
  { href: '/', label: 'Portfolio', Icon: ChartIcon },
  { href: '/cards', label: 'My Cards', Icon: CardsIcon },
  { href: '/scan', label: 'Scan', Icon: CameraIcon },
]

export default function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-zinc-950/95 backdrop-blur border-t border-zinc-800 z-50"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex max-w-lg mx-auto">
        {links.map(({ href, label, Icon }) => {
          const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors ${
                isActive ? 'text-amber-400' : 'text-zinc-400'
              }`}
            >
              <Icon className="w-6 h-6" />
              <span className="text-xs font-medium">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
