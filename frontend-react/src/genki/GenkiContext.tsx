import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import type { GenkiMessage } from './messages'

export type GenkiState =
  | 'idle' | 'happy' | 'excited' | 'proud' | 'curious' | 'sad'
  | 'thinking' | 'sleeping' | 'motivating' | 'celebrating' | 'encouraging' | 'walking'

interface GenkiContextValue {
  state: GenkiState
  message: GenkiMessage | null
  react: (msg: GenkiMessage) => void
  clear: () => void
}

const GenkiContext = createContext<GenkiContextValue | null>(null)

const TOAST_MS = 5500
const MODAL_MS = 4000

export function GenkiProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GenkiState>('idle')
  const [message, setMessage] = useState<GenkiMessage | null>(null)
  const dismissTimer = useRef<number | undefined>(undefined)

  const clear = () => {
    window.clearTimeout(dismissTimer.current)
    setMessage(null)
    setState('idle')
  }

  const react = (msg: GenkiMessage) => {
    window.clearTimeout(dismissTimer.current)
    setState(msg.state)
    setMessage(msg)
    if (msg.surface === 'toast') {
      dismissTimer.current = window.setTimeout(clear, TOAST_MS)
    } else if (msg.surface === 'modal') {
      // modal stays until the user dismisses it, but the glow/state settles back after a beat
      dismissTimer.current = window.setTimeout(() => setState('idle'), MODAL_MS)
    }
  }

  return (
    <GenkiContext.Provider value={{ state, message, react, clear }}>
      {children}
    </GenkiContext.Provider>
  )
}

export function useGenki() {
  const ctx = useContext(GenkiContext)
  if (!ctx) throw new Error('useGenki must be used within GenkiProvider')
  return ctx
}
