import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee } from '../types'

const SLOT_TIMES = ['Tue · 11:30 AM', 'Wed · 4:00 PM']

const OFFICE_EVENTS = [
  { icon: '☕', title: 'Cross-team coffee table', when: 'Wednesday · Office · 20 minutes' },
  { icon: '🎨', title: 'Show & tell: what we are building', when: 'Thursday · Hybrid · 30 minutes' },
  { icon: '🤝', title: 'New joiner welcome circle', when: 'Friday · Virtual + office · 25 minutes' },
]

const JOURNEY = [
  { step: '01', title: 'Days 1–30 · Find your people', blurb: 'Buddy, team map, key channels, policies, first welcome conversation.' },
  { step: '02', title: 'Days 31–60 · Find your rhythm', blurb: 'Meet SMEs, join a tribe, learn delivery rituals and contribute a small win.' },
  { step: '03', title: 'Days 61–90 · Make your mark', blurb: 'Share knowledge, explore a stretch opportunity and review growth with your manager.' },
]

export function Growth({ employee }: { employee: Employee }) {
  const [managers, setManagers] = useState<Employee[]>([])
  const [starters, setStarters] = useState<string[]>([])
  const [bookedSlots, setBookedSlots] = useState<Set<string>>(new Set())
  const [interestedEvents, setInterestedEvents] = useState<Set<string>>(new Set())
  const [tip, setTip] = useState<string | null>(null)

  useEffect(() => {
    api.get<Employee[]>('/employees').then((list) => setManagers(list.filter((e) => e.user_role === 'manager')))
    api.get<{ starters: string[] }>('/conversation-starters').then((r) => setStarters(r.starters))
  }, [])

  const bookSlot = async (manager: Employee, slot: string) => {
    const key = `${manager.id}-${slot}`
    await api.post('/mentoring-sessions', {
      mentor_id: manager.id,
      mentee_id: employee.id,
      mode: 'virtual',
      topic: `Career direction · requested slot ${slot}`,
    })
    setBookedSlots((prev) => new Set(prev).add(key))
  }

  const markInterested = (title: string) => setInterestedEvents((prev) => new Set(prev).add(title))

  return (
    <div>
      <h1>Growth & Manager Connect</h1>
      <p className="muted">Find support, prepare for conversations and make office days more intentional.</p>

      <div className="grid grid-2">
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>Manager connection slots</h2>
            <span className="tag green">Illustrative availability</span>
          </div>
          <p className="muted" style={{ fontSize: 12 }}>
            Choose a slot that works for both sides. Real calendar availability requires Outlook
            integration and manager consent.
          </p>
          {managers.length === 0 && <p className="muted">No managers found.</p>}
          {managers.map((m) => (
            <div key={m.id} className="slot-row">
              <div>
                <b>{m.name} · {m.role_title}</b>
                <div className="muted" style={{ fontSize: 11.5 }}>Career direction · Feedback · Growth plan</div>
              </div>
              <div className="slot-buttons">
                {SLOT_TIMES.map((slot) => {
                  const key = `${m.id}-${slot}`
                  return (
                    <button
                      key={slot}
                      className="btn btn-secondary"
                      disabled={bookedSlots.has(key)}
                      onClick={() => bookSlot(m, slot)}
                    >
                      {bookedSlots.has(key) ? 'Requested' : slot}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
          <div className="callout" style={{ marginTop: 14 }}>
            Hybrid employees can request either a virtual conversation or an in-office meeting. No
            office attendance is required to access a manager.
          </div>
        </div>

        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>Make your office day count</h2>
            <span className="tag orange">Opt-in</span>
          </div>
          {OFFICE_EVENTS.map((ev) => (
            <div key={ev.title} className="office-event">
              <b>{ev.icon} {ev.title}</b>
              <p className="muted" style={{ fontSize: 11.5 }}>{ev.when}</p>
              <button
                className="btn btn-secondary"
                disabled={interestedEvents.has(ev.title)}
                onClick={() => markInterested(ev.title)}
              >
                {interestedEvents.has(ev.title) ? 'Interest recorded' : "I'm interested"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Your first 90 days at Connect360</h2>
          {JOURNEY.map((j) => (
            <div key={j.step} className="journey-row">
              <span className="journey-dot">{j.step}</span>
              <div>
                <b>{j.title}</b>
                <p className="muted" style={{ fontSize: 12 }}>{j.blurb}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <h2>Conference conversation coach</h2>
          <p className="muted" style={{ fontSize: 12 }}>A simple prompt to help you start a confident conversation.</p>
          {starters.map((s) => (
            <div key={s} className="reason" style={{ marginBottom: 8 }}>{s}</div>
          ))}
          {tip && <div className="callout" style={{ marginTop: 10 }}>{tip}</div>}
          <button
            className="btn btn-secondary"
            style={{ marginTop: 10 }}
            onClick={() => setTip('Practice tip: introduce yourself, ask one open question, then listen for a shared interest.')}
          >
            Practise this opener
          </button>
        </div>
      </div>
    </div>
  )
}
