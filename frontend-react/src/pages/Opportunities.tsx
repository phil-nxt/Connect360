import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Opportunity } from '../types'
import { MatchRing } from '../components/Widgets'

export function Opportunities({ employee }: { employee: Employee }) {
  const [data, setData] = useState<{ mentors: Opportunity[]; communities: Opportunity[]; missions: Opportunity[] } | null>(null)

  useEffect(() => {
    api
      .get<{ mentors: Opportunity[]; communities: Opportunity[]; missions: Opportunity[] }>(
        `/employees/${employee.id}/opportunities`,
      )
      .then(setData)
  }, [employee.id])

  if (!data) return <p className="muted">Loading opportunities…</p>

  const sections: { title: string; items: Opportunity[] }[] = [
    { title: 'Mentors & SMEs', items: data.mentors },
    { title: 'Communities to join', items: data.communities },
    { title: 'Shared missions', items: data.missions },
  ]

  return (
    <div>
      <h1>Opportunity Radar</h1>
      <p className="muted">Deterministic, ranked and explained — the same ranking logic used across Connect360.</p>

      {sections.map((section) => (
        <div key={section.title} className="card">
          <h2>{section.title}</h2>
          {section.items.length === 0 && <p className="muted">Nothing new right now.</p>}
          {section.items.map((item, i) => (
            <div key={i} className="row" style={{ justifyContent: 'space-between', marginBottom: 12, borderBottom: '1px solid var(--line)', paddingBottom: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{item.title}</div>
                <div className="reason">{item.why.join(' · ')}</div>
              </div>
              <MatchRing percent={Math.round(item.score_percent)} size={46} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
