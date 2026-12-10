import { useEffect, useRef, useState } from 'react'
import './genki.css'
import { useGenki } from './GenkiContext'
import { GENKI_SVG, GENKI_STATE_EMOJI } from './messages'

const WANDER_MIN_MS = 18_000
const WANDER_MAX_MS = 32_000
const WANDER_DURATION_MS = 6_000

/** Persistent companion avatar — fixed position lands inside the sidebar column
 *  without threading props through Sidebar.tsx (sidebar is 248px wide).
 *  When nothing else is going on, Genki wanders a little on its own so it feels
 *  alive rather than a static icon — purely cosmetic, doesn't touch GenkiContext state. */
export function GenkiDock() {
  const { state, message, react, clear } = useGenki()
  const [wandering, setWandering] = useState(false)
  const dockText = message?.surface === 'dock' ? message.text : null
  const badge = GENKI_STATE_EMOJI[state]
  const wanderTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const scheduleNext = () => {
      const delay = WANDER_MIN_MS + Math.random() * (WANDER_MAX_MS - WANDER_MIN_MS)
      wanderTimer.current = window.setTimeout(() => {
        if (state === 'idle' && !dockText) {
          setWandering(true)
          window.setTimeout(() => setWandering(false), WANDER_DURATION_MS)
        }
        scheduleNext()
      }, delay)
    }
    scheduleNext()
    return () => window.clearTimeout(wanderTimer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggle = () => {
    if (dockText) clear()
    else react({ state: 'curious', surface: 'dock', text: 'Need a hand with anything?' })
  }

  return (
    <div
      className={`genki-dock state-${state} ${wandering ? 'wandering' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`Genki, your companion — currently ${state}`}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          toggle()
        }
      }}
    >
      <div className="genki-dock-figure">
        <img src={GENKI_SVG} alt="" width={64} height={64} />
        {badge && <span key={state} className="genki-badge" aria-hidden="true">{badge}</span>}
      </div>
      {dockText && (
        <div className="genki-dock-bubble" role="status" aria-live="polite">
          {dockText}
        </div>
      )}
    </div>
  )
}
