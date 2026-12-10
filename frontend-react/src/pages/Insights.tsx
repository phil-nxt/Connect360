import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Insights as InsightsType } from '../types'
import { StatCard } from '../components/Widgets'

export function Insights({ employee }: { employee: Employee }) {
  const [data, setData] = useState<InsightsType | null>(null)
  const allowed = employee.user_role === 'manager' || employee.user_role === 'admin'

  useEffect(() => {
    if (allowed) api.get<InsightsType>('/insights').then(setData)
  }, [allowed])

  if (!allowed) {
    return (
      <div className="card">
        <h2>Not available</h2>
        <p className="muted">Engagement Insights is visible only to managers and admins, and shows aggregate data only — never an individual ranking.</p>
      </div>
    )
  }

  if (!data) return <p className="muted">Loading insights…</p>

  return (
    <div>
      <h1>Engagement Insights</h1>
      <p className="muted">Aggregate only. Never used to rank individuals or favor office presence over remote participation.</p>

      <div className="grid grid-3">
        <StatCard num={data.active_employees} label="Active employees" />
        <StatCard num={data.meaningful_connections} label="Meaningful connections" />
        <StatCard num={data.cross_team_connections} label="Cross-team connections" />
        <StatCard num={data.mentoring_participation} label="Mentoring participation" />
        <StatCard num={data.community_participation} label="Community participation" />
        <StatCard num={`${data.mission_completion_rate}%`} label="Mission completion rate" />
        <StatCard num={data.knowledge_contributions} label="Knowledge contributions" />
        <StatCard num={data.recognition_activity} label="Recognition activity" />
        <StatCard num={data.learning_participation} label="Learning participation" />
      </div>

      <div className="card">
        <h2>Participation by work mode</h2>
        {Object.entries(data.participation_by_work_mode).map(([mode, rate]) => (
          <div key={mode} style={{ marginBottom: 8 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span>{mode}</span>
              <span>{Math.round(rate * 100)}%</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Department breakdown</h2>
          {data.department_breakdown.map((d) => (
            <div key={d.department} className="row" style={{ justifyContent: 'space-between' }}>
              <span>{d.department}</span>
              <span className="tag">{d.employee_count}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <h2>Location breakdown</h2>
          {data.location_breakdown.map((l) => (
            <div key={l.location} className="row" style={{ justifyContent: 'space-between' }}>
              <span>{l.location}</span>
              <span className="tag">{l.employee_count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
