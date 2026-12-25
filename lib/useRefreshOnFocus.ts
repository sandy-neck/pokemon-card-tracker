import { useEffect } from 'react'

/** Picks up cards scanned on another device while this window stayed open. */
export function useRefreshOnFocus(refresh: () => void) {
  useEffect(() => {
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refresh])
}
