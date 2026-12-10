import './genki.css'
import { useGenki } from './GenkiContext'
import { GENKI_SVG } from './messages'

/** Persistent companion avatar — fixed position lands inside the sidebar column
 *  without threading props through Sidebar.tsx (sidebar is 248px wide). */
export function GenkiDock() {
  const { state, message, react, clear } = useGenki()
  const dockText = message?.surface === 'dock' ? message.text : null

  const toggle = () => {
    if (dockText) clear()
    else react({ state: 'curious', surface: 'dock', text: 'Need a hand with anything?' })
  }

  return (
    <div
      className={`genki-dock state-${state}`}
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
      <img src={GENKI_SVG} alt="" width={64} height={64} />
      {dockText && (
        <div className="genki-dock-bubble" role="status" aria-live="polite">
          {dockText}
        </div>
      )}
    </div>
  )
}
