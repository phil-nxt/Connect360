import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Match } from '../types'

export function Growth({ employee }: { employee: Employee }) {
  const [mentors, setMentors] = useState<Match[]>([])
  const [starters, setStarters] = useState<string[]>([])
  const [requested, setRequested] = useState<Set<number>>(new Set())
  const [mode, setMode] = useState('virtual')
  const [topic, setTopic] = useState('')

  useEffect(() => {
    api.get<{ matches: Match[] }>(`/employees/${employee.id}/matches`).then((r) => setMentors(r.matches ?? []))
    api.get<{ starters: string[] }>('/conversation-starters').then((r) => setStarters(r.starters))
  }, [employee.id])

  const requestSession = async (mentorId: number) => {
    await api.post('/mentoring-sessions', {
      mentor_id: mentorId,
      mentee_id: employee.id,
      mode,
      topic: topic || 'Open-ended mentoring conversation',
    })
    setRequested((prev) => new Set(prev).add(mentorId))
  }

  return (
    <div>
      <h1>Growth & Manager Connect</h1>
      <p className="muted">Mentoring and knowledge-exchange — same deterministic matching as Swipe to Connect.</p>

      <div className="card">
        <h2>Request a mentoring session</h2>
        <div className="row">
          <div className="field" style={{ flex: 1 }}>
            <label>Mode</label>
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="virtual">Virtual</option>
              <option value="in_person">In person</option>
            </select>
          </div>
          <div className="field" style={{ flex: 2 }}>
            <label>Topic</label>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="What should the session focus on?" />
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Recommended mentors & SMEs</h2>
        {mentors.map((m) => (
          <div key={m.employee_id} className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', paddingBottom: 10, marginBottom: 10 }}>
            <div>
              <div style={{ fontWeight: 700 }}>{m.name}</div>
              <div className="muted">{m.role_title}</div>
              {m.shared_interests.length > 0 && (
                <div style={{ marginTop: 4 }}>
                  {m.shared_interests.map((i) => (
                    <span className="tag gold" key={i}>{i}</span>
                  ))}
                </div>
              )}
              <div className="reason">{m.why.join(' · ')}</div>
            </div>
            <button
              className="btn btn-secondary"
              disabled={requested.has(m.employee_id)}
              onClick={() => requestSession(m.employee_id)}
            >
              {requested.has(m.employee_id) ? 'Requested' : 'Request session'}
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Conversation starters</h2>
        <ul>
          {starters.map((s) => (
            <li key={s} className="muted" style={{ marginBottom: 6 }}>{s}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
