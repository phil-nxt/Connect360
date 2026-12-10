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
  const [missions, setMissions] = useState<Mission[] | null>(null)
  const [pending, setPending] = useState<Contribution[]>([])
  const [form, setForm] = useState<Record<number, { title: string; description: string }>>({})
  const [error, setError] = useState<string | null>(null)
  const [busyMissionId, setBusyMissionId] = useState<number | null>(null)
  const isValidator = employee.user_role === 'manager' || employee.user_role === 'admin'

  const load = async () => {
    try {
      const list = await api.get<Mission[]>('/missions?status=open')
      setMissions(list)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
      return
    }
    if (isValidator) {
      try {
        setPending(await api.get<Contribution[]>('/missions/pending-contributions'))
      } catch {
        setPending([])
      }
    }
  }

  useEffect(() => {
    load()
  }, [employee.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const join = async (missionId: number) => {
    setBusyMissionId(missionId)
    try {
      await api.post(`/missions/${missionId}/join`, { employee_id: employee.id })
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusyMissionId(null)
    }
  }

  const submit = async (missionId: number) => {
    const f = form[missionId]
    if (!f?.title) return
    setBusyMissionId(missionId)
    try {
      await api.post(`/missions/${missionId}/contributions`, {
        employee_id: employee.id,
        title: f.title,
        description: f.description ?? '',
      })
      setForm((prev) => ({ ...prev, [missionId]: { title: '', description: '' } }))
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusyMissionId(null)
    }
  }

  const validate = async (contributionId: number) => {
    try {
      await api.post(`/contributions/${contributionId}/validate`, { validated_by_employee_id: employee.id })
      await load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div>
      <h1>Shared Missions</h1>
      <p className="muted">Fixed, mission-defined XP — awarded only once a peer or manager validates your contribution.</p>

      {error && (
        <div className="card">
          <p>Something went wrong: {error}</p>
          <button className="btn btn-secondary" onClick={load} style={{ marginTop: 10 }}>
            Try again
          </button>
        </div>
      )}

      {missions === null && !error && <p className="muted">Loading missions…</p>}

      {missions !== null && missions.length === 0 && (
        <div className="card">
          <p className="muted">No open missions right now. Check back later.</p>
        </div>
      )}

      {missions?.map((m) => (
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
          <button className="btn btn-secondary" disabled={busyMissionId === m.id} onClick={() => join(m.id)}>
            Join mission
          </button>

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
          <button className="btn btn-primary" disabled={busyMissionId === m.id || !form[m.id]?.title} onClick={() => submit(m.id)}>
            Submit for validation
          </button>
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
