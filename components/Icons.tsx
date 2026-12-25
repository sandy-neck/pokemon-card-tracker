type Props = { className?: string }

function Svg({ className = 'w-5 h-5', children }: Props & { children: React.ReactNode }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const ChartIcon = (p: Props) => <Svg {...p}><path d="M4 19h16M6 15l4-5 3 3 5-7" /></Svg>
export const CardsIcon = (p: Props) => <Svg {...p}><rect x="8" y="3" width="12" height="16" rx="2" /><path d="M5 7v12a2 2 0 0 0 2 2h9" /></Svg>
export const CameraIcon = (p: Props) => <Svg {...p}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="3.5" /></Svg>
export const RefreshIcon = (p: Props) => <Svg {...p}><path d="M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5l2-2.500M20 20v-5h-5" /></Svg>
export const BackIcon = (p: Props) => <Svg {...p}><path d="M15 5l-7 7 7 7" /></Svg>
export const PokeballIcon = (p: Props) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h6M15 12h6" /><circle cx="12" cy="12" r="3" /></Svg>
