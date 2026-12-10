import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Opportunity, Passport } from '../types'
import { StatCard } from '../components/Widgets'
import { useNarration } from '../useNarration'

export function Home({ employee }: { employee: Employee }) {
  const [connections, setConnections] = useState<number | null>(null)
  const [passport, setPassport] = useState<Passport | null>(null)
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])

  useEffect(() => {
    api.get<{ count: number }>(`/employees/${employee.id}/connections`).then((r) => setConnections(r.count)).catch(() => {})
    api.get<Passport>(`/employees/${employee.id}/passport`).then(setPassport).catch(() => {})
    api
      .get<{ mentors: Opportunity[]; communities: Opportunity[]; missions: Opportunity[] }>(
        `/employees/${employee.id}/opportunities`,
      )
      .then((r) =>
        setOpportunities([
          ...(r.mentors ?? []).slice(0, 1),
          ...(r.communities ?? []).slice(0, 1),
          ...(r.missions ?? []).slice(0, 1),
        ]),
      )
      .catch(() => {})
  }, [employee.id])

  const top = opportunities[0]
  const fallback = top
    ? `${top.title} — ${top.why.join(', ')}`
    : 'Keep exploring — new matches appear as more colleagues join.'
  const narrated = useNarration(
    top ? `In one warm, upbeat sentence, tell ${employee.name} why this recommendation fits them: "${top.title}" because ${top.why.join(', ')}.` : null,
    fallback,
  )

  return (
    <div>
      <div className="banner">
        <div className="eyebrow" style={{ color: '#ddd6f7' }}>Welcome back</div>
        <h1 style={{ color: '#fff' }}>Hi {employee.name.split(' ')[0]}, here's your week at a glance</h1>
        <p>{narrated}</p>
      </div>

      <div className="grid grid-3">
        <StatCard num={connections ?? '—'} label="Active connections" icon="🤝" />
        <StatCard num={passport?.xp ?? '—'} label="Impact XP" icon="✧" />
        <StatCard num={passport?.earned.length ?? '—'} label="Stamps earned" icon="🏆" />
      </div>

      <div className="card">
        <h2>Recommended for you</h2>
        {opportunities.length === 0 && <p className="muted">No open recommendations right now — check back soon.</p>}
        {opportunities.map((o, i) => (
          <div key={i} style={{ marginBottom: 12 }}>
            <div style={{ fontWeight: 700 }}>{o.title}</div>
            <div className="reason">{o.why.join(' · ')}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
