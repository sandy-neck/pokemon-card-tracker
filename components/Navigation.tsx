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
    <nav className="fixed bottom-0 left-0 right-0 bg-zinc-950/95 backdrop-blur border-t border-zinc-800 z-50 md:top-0 md:right-auto md:w-52 md:border-t-0 md:border-r md:px-3 md:pt-6"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <p className="hidden md:block px-3 mb-6 text-lg font-bold text-white">PokéTracker</p>
      <div className="flex max-w-lg mx-auto md:flex-col md:gap-1">
        {links.map(({ href, label, Icon }) => {
          const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors md:flex-none md:flex-row md:justify-start md:gap-3 md:px-3 md:rounded-xl md:hover:bg-zinc-900 ${
                isActive ? 'text-amber-400 md:bg-zinc-900' : 'text-zinc-400'
              }`}
            >
              <Icon className="w-6 h-6" />
              <span className="text-xs font-medium md:text-sm">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
