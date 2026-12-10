import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { Employee, Match } from '../types'

const SWIPE_THRESHOLD = 90
const AXIS_LOCK_PX = 8
const FLY_OUT_DISTANCE = 700

type DragState = { startX: number; startY: number; dx: number; dy: number; axis: 'x' | 'y' | null } | null

const AVATAR_GRADIENTS = [
  'linear-gradient(145deg, #ff6aa6, #7955e8)',
  'linear-gradient(145deg, #ffb24c, #ff4f87)',
  'linear-gradient(145deg, #45d4ca, #3855c5)',
  'linear-gradient(145deg, #b9e84a, #45d4ca)',
  'linear-gradient(145deg, #7955e8, #45d4ca)',
]

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase()
}

function avatarGradient(employeeId: number) {
  return AVATAR_GRADIENTS[employeeId % AVATAR_GRADIENTS.length]
}

export function People({ employee }: { employee: Employee }) {
  const [matches, setMatches] = useState<Match[]>([])
  const [index, setIndex] = useState(0)
  const [sentIds, setSentIds] = useState<Set<number>>(new Set())
  const [note, setNote] = useState('')
  const [showNote, setShowNote] = useState(false)
  const [drag, setDrag] = useState<DragState>(null)
  const [exit, setExit] = useState<'left' | 'right' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [burst, setBurst] = useState(false)
  const lastTapRef = useRef(0)

  useEffect(() => {
    setIndex(0)
    setSentIds(new Set())
    api.get<{ matches: Match[] }>(`/employees/${employee.id}/matches?limit=15`).then((r) => setMatches(r.matches))
  }, [employee.id])

  const current = matches[index]
  const next = matches[index + 1]

  const advance = () => {
    setIndex((i) => Math.min(i + 1, matches.length))
    setDrag(null)
    setExit(null)
    setNote('')
    setShowNote(false)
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
    <div className="match-page">
      <div className="match-header">
        <h1>Swipe to Connect</h1>
        <p className="muted">Swipe right to connect, left to pass. Nothing happens until they say yes too.</p>
      </div>

      {error && (
        <div className="callout callout-error" role="alert">
          ⚠ {error}
        </div>
      )}

      {!current ? (
        <div className="card match-card match-empty">
          <span style={{ fontSize: 40 }}>✨</span>
          <p>You've been through today's matches. Check back later for more.</p>
        </div>
      ) : (
        <div className="swipe-stage">
          <div className="swipe-deck">
            {next && (
              <div
                className="card match-card behind"
                style={{ transform: `translateY(${peekLift}px) scale(${peekScale})`, opacity: 0.7 }}
              >
                <div className="match-avatar" style={{ background: avatarGradient(next.employee_id) }}>
                  {initialsOf(next.name)}
                </div>
              </div>
            )}

            <div
              className="card match-card"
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
              {burst && <div className="like-burst">✨</div>}

              {dragIntent && (
                <div className={`swipe-stamp ${dragIntent}`} style={{ opacity: intentStrength }}>
                  {dragIntent === 'right' ? 'LIKE' : 'NOPE'}
                </div>
              )}

              <div className="match-avatar-wrap">
                <div className="match-avatar" style={{ background: avatarGradient(current.employee_id) }}>
                  {initialsOf(current.name)}
                </div>
                <div className="match-score-badge">{current.score_percent}%</div>
              </div>

              <div className="match-name">{current.name}</div>
              <div className="match-role">{current.role_title}</div>
              <div className="match-meta">{current.department} · {current.location} · {current.work_mode}</div>

              <div className="match-badges">
                {current.is_mentor && <span className="pill pill-mentor">⭐ Mentor</span>}
                {current.is_mentee && <span className="pill pill-mentee">🎯 Mentee</span>}
              </div>

              <div className="match-chips">
                {current.skills_offer.map((s) => (
                  <span className="pill pill-skill" key={s}>{s}</span>
                ))}
              </div>

              {current.shared_interests.length > 0 && (
                <div className="match-chips" style={{ marginTop: 2 }}>
                  {current.shared_interests.map((i) => (
                    <span className="pill pill-interest" key={i}>✦ {i}</span>
                  ))}
                </div>
              )}

              <div className="match-why">{current.why.join(' · ')}</div>

              {showNote ? (
                <input
                  className="match-note-input"
                  placeholder="Say hello…"
                  autoFocus
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onPointerDown={(e) => e.stopPropagation()}
                />
              ) : (
                <button
                  className="match-note-toggle"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setShowNote(true)}
                >
                  💬 Add a note
                </button>
              )}
            </div>
          </div>

          <div className="match-actions">
            <button className="match-btn match-btn-pass" onClick={swipeLeft} aria-label="Pass">
              ✕
            </button>
            <button
              className="match-btn match-btn-like"
              disabled={sentIds.has(current.employee_id)}
              onClick={swipeRight}
              aria-label="Connect"
            >
              {sentIds.has(current.employee_id) ? '✓' : '🤝'}
            </button>
          </div>
          <p className="muted match-hint">Tip: double-tap the card to like instantly</p>
        </div>
      )}
    </div>
  )
}
