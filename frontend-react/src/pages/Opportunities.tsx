import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Opportunity } from '../types'
import type { PageKey } from '../nav'

const TYPE_META: Record<Opportunity['type'], { icon: string; tag: string; tagClass: string }> = {
  mentor: { icon: '🧠', tag: 'Mentoring', tagClass: 'blue' },
  community: { icon: '🤝', tag: 'Community', tagClass: 'green' },
  mission: { icon: '🚀', tag: 'Shared mission', tagClass: 'orange' },
}

function describe(o: Opportunity): string {
  const target = o.target as Record<string, unknown>
  if (o.type === 'mentor') {
    return `Learn from ${target.name as string}, ${target.role_title as string} in ${target.department as string}.`
  }
  if (o.type === 'community') {
    return (target.description as string) ?? 'A community of colleagues with shared interests.'
  }
  return (target.description as string) ?? 'A short, time-bound collaboration you can contribute to.'
}

function actionLabel(o: Opportunity): string {
  if (o.type === 'mentor') return "I'm interested"
  if (o.type === 'community') return 'Join circle'
  return 'View mission'
}

export function Opportunities({
  employee,
  onNavigate,
}: {
  employee: Employee
  onNavigate: (page: PageKey) => void
}) {
  const [data, setData] = useState<{ mentors: Opportunity[]; communities: Opportunity[]; missions: Opportunity[] } | null>(null)
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    api
      .get<{ mentors: Opportunity[]; communities: Opportunity[]; missions: Opportunity[] }>(
        `/employees/${employee.id}/opportunities`,
      )
      .then(setData)
  }, [employee.id])

  if (!data) return <p className="muted">Loading opportunities…</p>

  const items: Opportunity[] = [...data.mentors, ...data.communities, ...data.missions]

  const act = async (o: Opportunity, key: string) => {
    if (o.type === 'mentor') {
      await api.post('/connections/request', {
        requester_id: employee.id,
        recipient_id: (o.target as { id: number }).id,
        reason: 'Mentoring / learning exchange',
        note: '',
      })
      setDoneIds((prev) => new Set(prev).add(key))
    } else if (o.type === 'community') {
      await api.post(`/communities/${(o.target as { id: number }).id}/join`, { employee_id: employee.id })
      setDoneIds((prev) => new Set(prev).add(key))
    } else {
      onNavigate('missions')
    }
  }

  return (
    <div>
      <h1>Opportunity Radar</h1>
      <p className="muted">Activities selected around your interests, goals and preferred ways to connect.</p>

      {items.length === 0 ? (
        <div className="card">
          <p className="muted">No open recommendations right now — check back soon.</p>
        </div>
      ) : (
        <div className="grid grid-3">
          {items.map((o, i) => {
            const meta = TYPE_META[o.type]
            const key = `${o.type}-${i}`
            const done = doneIds.has(key)
            return (
              <div key={key} className="card opp-card">
                <div className="opp-icon">{meta.icon}</div>
                <span className={`tag ${meta.tagClass}`}>{meta.tag}</span>
                <h3 style={{ margin: '12px 0 5px' }}>{o.title}</h3>
                <p>{describe(o)}</p>
                {o.why.length > 0 && <div className="suggested">Suggested because: {o.why[0]}</div>}
                <div style={{ marginTop: 14 }}>
                  <button
                    className="btn btn-primary"
                    disabled={done}
                    onClick={() => act(o, key)}
                  >
                    {done ? 'Done' : actionLabel(o)}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
