import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Match } from '../types'
import { MatchRing } from '../components/Widgets'

export function People({ employee }: { employee: Employee }) {
  const [matches, setMatches] = useState<Match[]>([])
  const [index, setIndex] = useState(0)
  const [sentIds, setSentIds] = useState<Set<number>>(new Set())
  const [note, setNote] = useState('')

  useEffect(() => {
    setIndex(0)
    setSentIds(new Set())
    api.get<{ matches: Match[] }>(`/employees/${employee.id}/matches?limit=8`).then((r) => setMatches(r.matches))
  }, [employee.id])

  const current = matches[index]

  const connect = async () => {
    if (!current) return
    await api.post('/connections/request', {
      requester_id: employee.id,
      recipient_id: current.employee_id,
      reason: 'Mentoring / learning exchange',
      note,
    })
    setSentIds((prev) => new Set(prev).add(current.employee_id))
    setNote('')
    setIndex((i) => Math.min(i + 1, matches.length))
  }

  const skip = () => setIndex((i) => Math.min(i + 1, matches.length))

  return (
    <div>
      <h1>Swipe to Connect</h1>
      <p className="muted">
        Explainable, deterministic matches — nothing becomes an active connection until the other
        person accepts.
      </p>

      {!current ? (
        <div className="card">
          <p>You've been through today's matches. Check back later for more.</p>
        </div>
      ) : (
        <div className="card" style={{ maxWidth: 480 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ marginBottom: 2 }}>{current.name}</h2>
              <div className="muted">{current.role_title} · {current.department}</div>
              <div className="muted">{current.location} · {current.work_mode}</div>
            </div>
            <MatchRing percent={current.score_percent} />
          </div>

          <div style={{ marginTop: 12 }}>
            {current.skills_offer.map((s) => (
              <span className="skill" key={s}>{s}</span>
            ))}
          </div>
          <div className="reason">Why this match: {current.why.join(' · ')}</div>

          <div className="field" style={{ marginTop: 14 }}>
            <label>Optional note</label>
            <input
              placeholder="Say hello…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="row">
            <button className="btn btn-ghost" onClick={skip}>Skip</button>
            <button
              className="btn btn-primary"
              disabled={sentIds.has(current.employee_id)}
              onClick={connect}
            >
              {sentIds.has(current.employee_id) ? 'Request sent' : 'Connect'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
