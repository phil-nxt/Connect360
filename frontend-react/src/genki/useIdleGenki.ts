import { useEffect, useRef } from 'react'
import { useGenki } from './GenkiContext'
import { GENKI_MESSAGES } from './messages'

/** Puts Genki to sleep in the dock after a period of no interaction, wakes on the next one. */
export function useIdleGenki(idleMs = 90_000) {
  const { react, clear, state } = useGenki()
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const reset = () => {
      if (state === 'sleeping') clear()
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => react(GENKI_MESSAGES.sleeping()), idleMs)
    }
    reset()
    const events = ['mousemove', 'keydown', 'scroll', 'click']
    events.forEach((e) => window.addEventListener(e, reset))
    return () => {
      events.forEach((e) => window.removeEventListener(e, reset))
      window.clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])
}
