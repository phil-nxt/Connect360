import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Mission } from '../types'

interface Contribution {
  id: number
  mission_id: number
  employee_id: number
  employee_name: string
  mission_title: string
  title: string
  description: string
  status: string
}

export function Missions({ employee }: { employee: Employee }) {
  const [missions, setMissions] = useState<Mission[]>([])
  const [pending, setPending] = useState<Contribution[]>([])
  const [form, setForm] = useState<Record<number, { title: string; description: string }>>({})
  const isValidator = employee.user_role === 'manager' || employee.user_role === 'admin'

  const load = () => {
    api.get<Mission[]>('/missions?status=open').then(setMissions)
    if (isValidator) api.get<Contribution[]>('/missions/pending-contributions').then(setPending)
  }

  useEffect(load, [employee.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const join = async (missionId: number) => {
    await api.post(`/missions/${missionId}/join`, { employee_id: employee.id })
    load()
  }

  const submit = async (missionId: number) => {
    const f = form[missionId]
    if (!f?.title) return
    await api.post(`/missions/${missionId}/contributions`, {
      employee_id: employee.id,
      title: f.title,
      description: f.description ?? '',
    })
    setForm((prev) => ({ ...prev, [missionId]: { title: '', description: '' } }))
    load()
  }

  const validate = async (contributionId: number) => {
    await api.post(`/contributions/${contributionId}/validate`, { validated_by_employee_id: employee.id })
    load()
  }

  return (
    <div>
      <h1>Shared Missions</h1>
      <p className="muted">Fixed, mission-defined XP — awarded only once a peer or manager validates your contribution.</p>

      {missions.map((m) => (
        <div key={m.id} className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ marginBottom: 2 }}>{m.title}</h2>
              <p className="muted">{m.description}</p>
            </div>
            <span className="tag gold">{m.points_available} XP</span>
          </div>
          <div style={{ marginBottom: 10 }}>
            <span className="tag blue">{m.category}</span>
            <span className="tag">{m.difficulty}</span>
            <span className="tag">{m.duration_days} days</span>
          </div>
          <button className="btn btn-secondary" onClick={() => join(m.id)}>Join mission</button>

          <div className="field" style={{ marginTop: 14 }}>
            <label>Submit a contribution</label>
            <input
              placeholder="Title"
              value={form[m.id]?.title ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, [m.id]: { ...prev[m.id], title: e.target.value, description: prev[m.id]?.description ?? '' } }))}
              style={{ marginBottom: 6 }}
            />
            <textarea
              placeholder="What did you share and why/when is it useful?"
              rows={2}
              value={form[m.id]?.description ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, [m.id]: { ...prev[m.id], description: e.target.value, title: prev[m.id]?.title ?? '' } }))}
            />
          </div>
          <button className="btn btn-primary" onClick={() => submit(m.id)}>Submit for validation</button>
        </div>
      ))}

      {isValidator && (
        <div className="card">
          <h2>Pending contributions to validate</h2>
          {pending.length === 0 && <p className="muted">Nothing waiting on review.</p>}
          {pending.map((c) => (
            <div key={c.id} className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', paddingBottom: 10, marginBottom: 10 }}>
              <div>
                <div style={{ fontWeight: 700 }}>{c.title}</div>
                <div className="muted">{c.employee_name} · {c.mission_title}</div>
                <div className="reason">{c.description}</div>
              </div>
              <button className="btn btn-secondary" onClick={() => validate(c.id)}>Validate</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
