import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, SerendipityMatch } from '../types'

export function SerendipityCard({ employee }: { employee: Employee }) {
  const [match, setMatch] = useState<SerendipityMatch | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get<{ match: SerendipityMatch | null }>(`/employees/${employee.id}/serendipity-match`)
      .then((r) => setMatch(r.match))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [employee.id])

  const respond = async (status: 'accepted' | 'snoozed' | 'skipped') => {
    if (!match) return
    const res = await api.post<{ match: SerendipityMatch }>(
      `/employees/serendipity-match/${match.id}/respond`,
      { status },
    )
    setMatch(res.match)
  }

  if (loading) return null
  if (!match) return null

  return (
    <div className="card serendipity-card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>🎲 Your random coffee this week</h2>
        <span className="tag gold">{match.score_percent}% fit</span>
      </div>
      <p className="muted" style={{ fontSize: 12.5 }}>
        The AI picked this match proactively — no swiping needed. One a week, easy to skip.
      </p>

      <div className="row serendipity-person" style={{ gap: 12, marginTop: 10 }}>
        <div className="avatar serendipity-avatar">{match.match_avatar_initials}</div>
        <div>
          <b>{match.match_name}</b>
          <div className="muted" style={{ fontSize: 12 }}>
            {match.match_role_title} · {match.match_department}
          </div>
        </div>
      </div>

      <div className="reason" style={{ marginTop: 10 }}>{match.why.join(' · ')}</div>

      {match.icebreakers.length > 0 && (
        <div className="serendipity-icebreakers">
          <b style={{ fontSize: 12 }}>Icebreakers:</b>
          <ul>
            {match.icebreakers.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </div>
      )}

      {match.status === 'pending' ? (
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <button className="btn btn-primary" onClick={() => respond('accepted')}>
            ☕ Set up the chat
          </button>
          <button className="btn btn-secondary" onClick={() => respond('snoozed')}>
            Snooze
          </button>
          <button className="btn btn-ghost" onClick={() => respond('skipped')}>
            Skip
          </button>
        </div>
      ) : (
        <div className="callout" style={{ marginTop: 12 }}>
          {match.status === 'accepted' && '☕ Nice — go grab that chat this week.'}
          {match.status === 'snoozed' && '😴 Snoozed — we\'ll try again next week.'}
          {match.status === 'skipped' && 'No worries — skipped for this week.'}
        </div>
      )}
    </div>
  )
}
