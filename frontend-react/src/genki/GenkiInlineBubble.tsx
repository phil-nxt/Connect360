import { useGenki } from './GenkiContext'
import { GENKI_SVG } from './messages'

/** Standalone Genki + speech line for screens rendered outside the app shell
 *  (Login, Onboarding) — no dock chrome, just the SVG and whatever Genki's
 *  reacting to right now, falling back to a quiet default greeting. */
export function GenkiInlineBubble({ fallback = "Hey, I'm Genki 👋 — I'll be around to cheer you on." }: { fallback?: string }) {
  const { message } = useGenki()
  const text = message?.text ?? fallback

  return (
    <div className="row" style={{ gap: 10, alignItems: 'center', marginBottom: 14 }} role="status" aria-live="polite">
      <img src={GENKI_SVG} alt="" width={44} height={44} />
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{text}</p>
    </div>
  )
}
