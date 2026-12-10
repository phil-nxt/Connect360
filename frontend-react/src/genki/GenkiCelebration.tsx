import { useGenki } from './GenkiContext'
import { GENKI_SVG } from './messages'

/** Modal for genuinely big moments only (new stamp, level up) — reuses the existing
 *  .modal-overlay/.modal pattern from CheckinDialog/DailyBoostPopup so it looks native. */
export function GenkiCelebration() {
  const { message, clear } = useGenki()
  if (!message || message.surface !== 'modal') return null

  return (
    <div className="modal-overlay" onClick={clear}>
      <div className="modal" style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
        <img src={GENKI_SVG} alt="" className="genki-modal-mascot" />
        <p style={{ fontSize: 16, fontWeight: 700, margin: '4px 0 14px' }}>{message.text}</p>
        <button className="btn btn-primary" onClick={clear}>
          Nice!
        </button>
      </div>
    </div>
  )
}
