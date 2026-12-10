import { useGenki } from './GenkiContext'

/** Transient top-right reaction bubble — never blocks input, auto-dismisses (see GenkiContext). */
export function GenkiToast() {
  const { message, state, clear } = useGenki()
  if (!message || message.surface !== 'toast') return null

  return (
    <div className={`genki-toast state-${state}`} role="status" aria-live="polite">
      <img src="/genki.svg" alt="" />
      <span>{message.text}</span>
      <button className="genki-toast-close" aria-label="Dismiss" onClick={clear}>
        ✕
      </button>
    </div>
  )
}
