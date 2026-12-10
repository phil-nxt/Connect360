import { useEffect, useRef, useState } from 'react'
import './genki.css'
import { useGenki } from './GenkiContext'
import { GENKI_SVG, GENKI_STATE_EMOJI } from './messages'

const EDGE_MARGIN = 16
const WALK_SPEED_PX_PER_S = 110
const MIN_WALK_MS = 1200
const PAUSE_MIN_MS = 5_000
const PAUSE_MAX_MS = 14_000
const FIRST_WALK_DELAY_MS = 3_000

function randomTargetX() {
  const max = Math.max(EDGE_MARGIN, window.innerWidth - 80)
  return EDGE_MARGIN + Math.random() * (max - EDGE_MARGIN)
}

/** Persistent companion that roams freely along the bottom of the screen rather
 *  than sitting pinned in one spot — purely cosmetic positioning, independent of
 *  GenkiContext's emotional state, so it doesn't fight with reactions/messages. */
export function GenkiDock() {
  const { state, message, react, clear } = useGenki()
  const [x, setX] = useState<number>(EDGE_MARGIN)
  const [facingLeft, setFacingLeft] = useState(false)
  const [walking, setWalking] = useState(false)
  const [durationS, setDurationS] = useState(0)
  const xRef = useRef(x)
  const dockTextRef = useRef<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const dockText = message?.surface === 'dock' ? message.text : null
  const badge = GENKI_STATE_EMOJI[state]

  useEffect(() => {
    dockTextRef.current = dockText
  }, [dockText])

  useEffect(() => {
    const walkOnce = () => {
      if (dockTextRef.current) return // don't wander off mid-conversation
      const target = randomTargetX()
      const distance = Math.abs(target - xRef.current)
      const duration = Math.max(MIN_WALK_MS, (distance / WALK_SPEED_PX_PER_S) * 1000)
      setFacingLeft(target < xRef.current)
      setDurationS(duration / 1000)
      setWalking(true)
      xRef.current = target
      setX(target)
      timer.current = window.setTimeout(() => {
        setWalking(false)
        scheduleNext()
      }, duration)
    }
    const scheduleNext = () => {
      const pause = PAUSE_MIN_MS + Math.random() * (PAUSE_MAX_MS - PAUSE_MIN_MS)
      timer.current = window.setTimeout(walkOnce, pause)
    }
    timer.current = window.setTimeout(walkOnce, FIRST_WALK_DELAY_MS)
    return () => window.clearTimeout(timer.current)
  }, [])

  const toggle = () => {
    if (dockText) clear()
    else react({ state: 'curious', surface: 'dock', text: 'Need a hand with anything?' })
  }

  return (
    <div
      className={`genki-dock state-${state} ${walking ? 'walking' : ''}`}
      style={{ left: x, transitionDuration: `${durationS}s` }}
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
        <div className="genki-figure-3d">
          <div className="genki-figure-3d-inner">
            <div className={`genki-figure-flip ${facingLeft ? 'facing-left' : ''}`}>
              <img src={GENKI_SVG} alt="" width={64} height={64} />
            </div>
          </div>
        </div>
        {badge && <span key={state} className="genki-badge" aria-hidden="true">{badge}</span>}
        <div className="genki-ground-shadow" />
      </div>
      {dockText && (
        <div className="genki-dock-bubble" role="status" aria-live="polite">
          {dockText}
        </div>
      )}
    </div>
  )
}
