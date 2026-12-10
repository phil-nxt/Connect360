import { useEffect, useState } from 'react'
import { api } from '../api'
import type { ConnectionRequest, Employee, MentoringSession } from '../types'

export function Requests({ employee }: { employee: Employee }) {
  const [connectionRequests, setConnectionRequests] = useState<ConnectionRequest[]>([])
  const [sessions, setSessions] = useState<MentoringSession[]>([])

  const load = () => {
    api
      .get<ConnectionRequest[]>(`/employees/${employee.id}/connections/requests`)
      .then(setConnectionRequests)
    api
      .get<MentoringSession[]>(`/employees/${employee.id}/mentoring-sessions`)
      .then((all) => setSessions(all.filter((s) => s.status === 'requested')))
  }

  useEffect(load, [employee.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const respondToConnection = async (id: number, accept: boolean) => {
    await api.post(`/connections/requests/${id}/respond`, { accept })
    load()
  }

  const respondToSession = async (id: number, status: 'confirmed' | 'cancelled') => {
    await api.post(`/mentoring-sessions/${id}/respond`, { status })
    load()
  }

  const incomingSessions = sessions.filter((s) => s.mentor_id === employee.id)

  return (
    <div>
      <h1>Requests Inbox</h1>
      <p className="muted">
        Whether you're acting as a mentor or a mentee, respond to the people who've reached out to
        you here.
      </p>

      <div className="card">
        <h2>Connection requests</h2>
        {connectionRequests.length === 0 ? (
          <p className="muted">No pending connection requests.</p>
        ) : (
          connectionRequests.map((r) => (
            <div
              key={r.id}
              className="row"
              style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', paddingBottom: 10, marginBottom: 10 }}
            >
              <div className="row" style={{ alignItems: 'center' }}>
                <div className="avatar">{r.requester_avatar_initials}</div>
                <div>
                  <div style={{ fontWeight: 700 }}>{r.requester_name}</div>
                  <div className="muted">{r.requester_role_title} · {r.requester_department}</div>
                  {r.note && <div className="reason">"{r.note}"</div>}
                </div>
              </div>
              <div className="row">
                <button className="btn btn-ghost" onClick={() => respondToConnection(r.id, false)}>Decline</button>
                <button className="btn btn-primary" onClick={() => respondToConnection(r.id, true)}>Accept</button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h2>Mentoring session requests (as mentor)</h2>
        {incomingSessions.length === 0 ? (
          <p className="muted">No pending mentoring session requests.</p>
        ) : (
          incomingSessions.map((s) => (
            <div
              key={s.id}
              className="row"
              style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', paddingBottom: 10, marginBottom: 10 }}
            >
              <div className="row" style={{ alignItems: 'center' }}>
                <div className="avatar">{s.mentee_avatar_initials}</div>
                <div>
                  <div style={{ fontWeight: 700 }}>{s.mentee_name}</div>
                  <div className="muted">{s.mode} · {s.topic}</div>
                </div>
              </div>
              <div className="row">
                <button className="btn btn-ghost" onClick={() => respondToSession(s.id, 'cancelled')}>Decline</button>
                <button className="btn btn-primary" onClick={() => respondToSession(s.id, 'confirmed')}>Confirm</button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
