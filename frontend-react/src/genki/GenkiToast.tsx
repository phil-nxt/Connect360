import { useGenki } from './GenkiContext'
import { GENKI_SVG, GENKI_STATE_EMOJI } from './messages'

/** Transient top-right reaction bubble — never blocks input, auto-dismisses (see GenkiContext). */
export function GenkiToast() {
  const { message, state, clear } = useGenki()
  if (!message || message.surface !== 'toast') return null
  const badge = GENKI_STATE_EMOJI[state]

  return (
    <div className={`genki-toast state-${state}`} role="status" aria-live="polite">
      <div className="genki-toast-figure">
        <img src={GENKI_SVG} alt="" />
        {badge && <span className="genki-badge" aria-hidden="true">{badge}</span>}
      </div>
      <span>{message.text}</span>
      <button className="genki-toast-close" aria-label="Dismiss" onClick={clear}>
        ✕
      </button>
    </div>
  )
}
