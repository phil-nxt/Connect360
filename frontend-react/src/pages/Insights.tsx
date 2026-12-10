import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Insights as InsightsType, PersonalInsights } from '../types'
import { StatCard } from '../components/Widgets'

function PersonalInsightsPanel({ employee }: { employee: Employee }) {
  const [mine, setMine] = useState<PersonalInsights | null>(null)

  useEffect(() => {
    api.get<PersonalInsights>(`/insights/me?employee_id=${employee.id}`).then(setMine).catch(() => {})
  }, [employee.id])

  if (!mine) return <p className="muted">Loading your engagement…</p>

  const connDelta = mine.mine.connections - mine.department_average.avg_connections
  const xpDelta = mine.mine.xp - mine.department_average.avg_xp

  return (
    <div className="card personal-insights-card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>✨ My Engagement</h2>
        <span className="tag blue">{mine.department} · just for you</span>
      </div>
      <p className="muted" style={{ fontSize: 12.5 }}>
        Your own activity, compared only to your department's anonymous average — never to a named colleague.
      </p>

      <div className="grid grid-3" style={{ marginTop: 12 }}>
        <StatCard num={mine.mine.connections} label="My connections" icon="🤝" />
        <StatCard num={mine.mine.cross_team_connections} label="Cross-team connections" icon="🌐" />
        <StatCard num={mine.mine.xp} label="My XP" icon="✧" />
        <StatCard num={mine.mine.mentoring_sessions} label="Mentoring sessions" icon="🧭" />
        <StatCard num={mine.mine.communities} label="Communities joined" icon="🌈" />
        <StatCard num={mine.mine.validated_contributions} label="Validated contributions" icon="💡" />
        <StatCard num={mine.mine.quiz_correct} label="Brain sparks answered right" icon="🧠" />
        <StatCard num={mine.mine.checkins} label="Weekly check-ins" icon="📅" />
      </div>

      <div className="personal-insights-compare">
        <div>
          <span className="muted" style={{ fontSize: 12 }}>Connections vs. department average ({mine.department_average.avg_connections})</span>
          <div className={`personal-insights-delta ${connDelta >= 0 ? 'up' : 'down'}`}>
            {connDelta >= 0 ? '▲' : '▼'} {Math.abs(connDelta).toFixed(1)}
          </div>
        </div>
        <div>
          <span className="muted" style={{ fontSize: 12 }}>XP vs. department average ({mine.department_average.avg_xp})</span>
          <div className={`personal-insights-delta ${xpDelta >= 0 ? 'up' : 'down'}`}>
            {xpDelta >= 0 ? '▲' : '▼'} {Math.abs(xpDelta).toFixed(1)}
          </div>
        </div>
      </div>
    </div>
  )
}

export function Insights({ employee }: { employee: Employee }) {
  const [data, setData] = useState<InsightsType | null>(null)
  const allowed = employee.user_role === 'manager' || employee.user_role === 'admin'

  useEffect(() => {
    if (allowed) api.get<InsightsType>(`/insights?employee_id=${employee.id}`).then(setData).catch(() => {})
  }, [allowed, employee.id])

  if (!allowed) {
    return (
      <div>
        <h1>Engagement Insights</h1>
        <PersonalInsightsPanel employee={employee} />
        <div className="card">
          <h2>Company-wide aggregates</h2>
          <p className="muted">Visible only to managers and admins, and always aggregate data — never an individual ranking.</p>
        </div>
      </div>
    )
  }

  if (!data) return <p className="muted">Loading insights…</p>

  return (
    <div>
      <h1>Engagement Insights</h1>
      <p className="muted">Aggregate only. Never used to rank individuals or favor office presence over remote participation.</p>

      <PersonalInsightsPanel employee={employee} />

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
