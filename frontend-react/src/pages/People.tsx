import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { Employee, Match } from '../types'
import { MatchRing } from '../components/Widgets'

const SWIPE_THRESHOLD = 90
const AXIS_LOCK_PX = 8
const FLY_OUT_DISTANCE = 700

type DragState = { startX: number; startY: number; dx: number; dy: number; axis: 'x' | 'y' | null } | null

export function People({ employee }: { employee: Employee }) {
  const [matches, setMatches] = useState<Match[]>([])
  const [index, setIndex] = useState(0)
  const [sentIds, setSentIds] = useState<Set<number>>(new Set())
  const [note, setNote] = useState('')
  const [drag, setDrag] = useState<DragState>(null)
  const [exit, setExit] = useState<'left' | 'right' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [burst, setBurst] = useState(false)
  const lastTapRef = useRef(0)

  useEffect(() => {
    setIndex(0)
    setSentIds(new Set())
    api.get<{ matches: Match[] }>(`/employees/${employee.id}/matches?limit=8`).then((r) => setMatches(r.matches))
  }, [employee.id])

  const current = matches[index]
  const next = matches[index + 1]

  const advance = () => {
    setIndex((i) => Math.min(i + 1, matches.length))
    setDrag(null)
    setExit(null)
    setNote('')
  }

  const connect = async (target?: Match) => {
    const person = target ?? current
    if (!person) return
    await api.post('/connections/request', {
      requester_id: employee.id,
      recipient_id: person.employee_id,
      reason: 'Mentoring / learning exchange',
      note,
    })
    setSentIds((prev) => new Set(prev).add(person.employee_id))
  }

  const triggerBurst = () => {
    setBurst(true)
    setTimeout(() => setBurst(false), 700)
  }

  const swipeRight = async () => {
    if (!current || exit) return
    setError(null)
    setExit('right')
    try {
      await connect(current)
      setTimeout(advance, 220)
    } catch {
      setError('Could not send connection request. Please try again.')
      setExit(null)
      setDrag(null)
    }
  }

  const swipeLeft = () => {
    if (!current || exit) return
    setError(null)
    setExit('left')
    setTimeout(advance, 220)
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (exit) return
    setDrag({ startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, axis: null })
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag || exit) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    let axis = drag.axis
    if (!axis && (Math.abs(dx) > AXIS_LOCK_PX || Math.abs(dy) > AXIS_LOCK_PX)) {
      axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (axis === 'x') (e.target as Element).setPointerCapture?.(e.pointerId)
    }
    if (axis === 'y') return // let the page scroll vertically instead of dragging the card
    setDrag({ ...drag, dx, dy, axis })
  }

  const endDrag = () => {
    if (!drag || exit) return
    if (drag.axis === 'x' && drag.dx > SWIPE_THRESHOLD) swipeRight()
    else if (drag.axis === 'x' && drag.dx < -SWIPE_THRESHOLD) swipeLeft()
    else {
      const isTap = !drag.axis && Math.abs(drag.dx) < 6 && Math.abs(drag.dy) < 6
      if (isTap) {
        const now = Date.now()
        if (now - lastTapRef.current < 300 && !sentIds.has(current?.employee_id ?? -1)) {
          triggerBurst()
          swipeRight()
        }
        lastTapRef.current = now
      }
      setDrag(null)
    }
  }

  const activeDx = drag?.axis === 'x' ? drag.dx : 0
  const activeDy = drag?.axis === 'x' ? drag.dy : 0
  const dx = exit === 'left' ? -FLY_OUT_DISTANCE : exit === 'right' ? FLY_OUT_DISTANCE : activeDx
  const dy = exit ? activeDy * 0.3 : activeDy
  const rotate = dx / 18
  const dragIntent = exit ?? (activeDx > 24 ? 'right' : activeDx < -24 ? 'left' : null)
  const intentStrength = Math.min(1, Math.abs(exit ? FLY_OUT_DISTANCE : activeDx) / SWIPE_THRESHOLD)
  const peekScale = 0.94 + 0.06 * Math.min(1, Math.abs(dx) / SWIPE_THRESHOLD)
  const peekLift = 10 - 10 * Math.min(1, Math.abs(dx) / SWIPE_THRESHOLD)

  return (
    <div className="people-page">
      <div className="hud-header">
        <div className="eyebrow">⚡ Match Protocol // Live</div>
        <h1>Swipe to Connect</h1>
        <p className="muted">
          Explainable, deterministic matches — nothing becomes an active connection until the other
          person accepts. Drag the card right to connect, left to skip, or double-tap to connect instantly.
        </p>
      </div>

      {error && (
        <div className="callout callout-error" role="alert">
          ⚠ {error}
        </div>
      )}

      {!current ? (
        <div className="card holo-card">
          <p>You've been through today's matches. Check back later for more.</p>
        </div>
      ) : (
        <div className="swipe-stage">
          <div className="swipe-deck">
            {next && (
              <div
                className="card swipe-card holo-card behind"
                style={{ transform: `translateY(${peekLift}px) scale(${peekScale})`, opacity: 0.7 }}
              >
                <h2 style={{ marginBottom: 2 }}>{next.name}</h2>
                <div className="muted">{next.role_title} · {next.department}</div>
              </div>
            )}

            <div
              className="card swipe-card holo-card"
              style={{
                transform: `translate(${dx}px, ${dy}px) rotate(${rotate}deg)`,
                transition: drag ? 'none' : 'transform .25s cubic-bezier(.2,.7,.3,1)',
                cursor: drag ? 'grabbing' : 'grab',
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <span className="holo-corner tl" />
              <span className="holo-corner tr" />
              <span className="holo-corner bl" />
              <span className="holo-corner br" />

              {burst && <div className="like-burst">⚡</div>}

              {dragIntent && (
                <div className={`swipe-stamp ${dragIntent}`} style={{ opacity: intentStrength }}>
                  {dragIntent === 'right' ? '⚡ CONNECT' : '✕ SKIP'}
                </div>
              )}

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ marginBottom: 2 }}>{current.name}</h2>
                  <div className="muted">{current.role_title} · {current.department}</div>
                  <div className="muted">{current.location} · {current.work_mode}</div>
                  <div style={{ marginTop: 6 }}>
                    {current.is_mentor && <span className="tag green">⭐ Mentor</span>}
                    {current.is_mentee && <span className="tag blue">🎯 Mentee</span>}
                  </div>
                </div>
                <MatchRing percent={current.score_percent} />
              </div>

              <div style={{ marginTop: 12 }}>
                {current.skills_offer.map((s) => (
                  <span className="skill" key={s}>{s}</span>
                ))}
              </div>

              {current.shared_interests.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
                    Shared interests
                  </div>
                  {current.shared_interests.map((i) => (
                    <span className="tag gold" key={i}>{i}</span>
                  ))}
                </div>
              )}

              <div className="reason">
                <span className="reason-prompt">&gt;</span> Why this match: {current.why.join(' · ')}
              </div>

              <div className="field" style={{ marginTop: 14 }}>
                <label>Optional note</label>
                <input
                  placeholder="Say hello…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onPointerDown={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          </div>

          <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
            <button className="btn btn-ghost btn-arcade" onClick={swipeLeft}>✕ Skip</button>
            <button
              className="btn btn-primary btn-arcade"
              disabled={sentIds.has(current.employee_id)}
              onClick={swipeRight}
            >
              {sentIds.has(current.employee_id) ? '✓ Request sent' : '⚡ Connect'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
