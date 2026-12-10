import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { Employee, Mission, MissionProgress } from '../types'
import { useGenki } from '../genki/GenkiContext'
import { GENKI_MESSAGES } from '../genki/messages'

interface PendingContribution {
  id: number
  mission_id: number
  employee_id: number
  employee_name: string
  mission_title: string
  title: string
  description: string
  status: string
}

const STATUS_TAG: Record<string, string> = { open: 'blue', in_progress: 'green', completed: 'gold' }
const STATUS_LABEL: Record<string, string> = { open: 'Open', in_progress: 'In progress', completed: 'Completed' }

export function Missions({ employee }: { employee: Employee }) {
  const [missions, setMissions] = useState<Mission[] | null>(null)
  const [details, setDetails] = useState<Record<number, MissionProgress>>({})
  const [pending, setPending] = useState<PendingContribution[]>([])
  const [form, setForm] = useState<Record<number, { title: string; description: string }>>({})
  const [error, setError] = useState<string | null>(null)
  const [busyMissionId, setBusyMissionId] = useState<number | null>(null)
  const isValidator = employee.user_role === 'manager' || employee.user_role === 'admin'
  const { react } = useGenki()
  const completedMissions = useRef<Set<number>>(new Set())

  const load = async () => {
    try {
      const list = await api.get<Mission[]>('/missions?status=open')
      setMissions(list)
      setError(null)
      const detailEntries = await Promise.all(
        list.map((m) => api.get<MissionProgress>(`/missions/${m.id}/progress`).then((d) => [m.id, d] as const)),
      )
      setDetails(Object.fromEntries(detailEntries))
      detailEntries.forEach(([id, d]) => {
        if (d.progress >= 1 && !completedMissions.current.has(id)) {
          completedMissions.current.add(id)
          react(GENKI_MESSAGES.missionComplete())
        }
      })
    } catch (e) {
      setError((e as Error).message)
      return
    }
    if (isValidator) {
      try {
        setPending(await api.get<PendingContribution[]>('/missions/pending-contributions'))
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
    if (!f?.title || f.description.trim().length < 12) return
    setBusyMissionId(missionId)
    try {
      await api.post(`/missions/${missionId}/contributions`, {
        employee_id: employee.id,
        title: f.title,
        description: f.description,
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
      <p className="muted">Small, time-bound activities that turn connection into useful contribution.</p>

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

      {missions?.map((m) => {
        const detail = details[m.id]
        const validatedCount = detail?.contributions.filter((c) => c.status === 'validated').length ?? 0
        const memberCount = detail?.members.length ?? 0
        const pct = Math.round((detail?.progress ?? 0) * 100)
        const f = form[m.id]
        return (
          <div key={m.id} className="grid grid-mission">
            <div className="card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0 }}>{m.title}</h2>
                <span className={`tag ${STATUS_TAG[m.status] ?? ''}`}>{STATUS_LABEL[m.status] ?? m.status}</span>
              </div>
              <p className="muted">{m.description}</p>
              <div className="progress-track">
                <span className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                {validatedCount} of {memberCount || '—'} contributions validated · {pct}% progress
              </div>

              <div className="mission-box">
                <div className="top">
                  <b>Mission brief</b>
                  <span className="tag gold">{m.points_available} Impact XP</span>
                </div>
                <p className="muted" style={{ fontSize: 12 }}>{m.completion_criteria}</p>
                <button className="btn btn-secondary" disabled={busyMissionId === m.id} onClick={() => join(m.id)}>
                  Join mission
                </button>
              </div>

              <div className="mission-box">
                <div className="top">
                  <b>Submit a contribution</b>
                  <span className="tag">Validation required</span>
                </div>
                <p className="muted" style={{ fontSize: 12 }}>
                  A contribution is counted when it's submitted with context and confirmed useful by a
                  validator. Quality matters more than volume.
                </p>
                <div className="field" style={{ marginTop: 10 }}>
                  <input
                    placeholder="Contribution title"
                    value={f?.title ?? ''}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, [m.id]: { title: e.target.value, description: prev[m.id]?.description ?? '' } }))
                    }
                    style={{ marginBottom: 6 }}
                  />
                  <textarea
                    placeholder="What did you share and when is it useful?"
                    rows={3}
                    value={f?.description ?? ''}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, [m.id]: { title: prev[m.id]?.title ?? '', description: e.target.value } }))
                    }
                  />
                </div>
                <button
                  className="btn btn-primary"
                  disabled={busyMissionId === m.id || !f?.title || (f?.description.trim().length ?? 0) < 12}
                  onClick={() => submit(m.id)}
                >
                  Submit for peer validation
                </button>
              </div>
            </div>

            <div className="card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0 }}>Mission team</h2>
                <span className="tag">Cross-location</span>
              </div>
              {(detail?.members ?? []).map((member) => (
                <div key={member.employee_id} className="member-row">
                  <div className="member-pic">{member.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}</div>
                  <div style={{ flex: 1 }}>
                    <b style={{ display: 'block', fontSize: 13 }}>{member.name}</b>
                    <div className="muted" style={{ fontSize: 11 }}>{member.location} · {member.work_mode}</div>
                  </div>
                  <span className="tag green">{member.role}</span>
                </div>
              ))}
              {detail && detail.members.length === 0 && <p className="muted">No one has joined yet — be the first.</p>}
              <div className="callout" style={{ marginTop: 14 }}>
                Remote and office participants complete the same brief and receive the same
                recognition for equivalent contributions.
              </div>
            </div>
          </div>
        )
      })}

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
