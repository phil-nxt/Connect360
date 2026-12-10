import { useState } from 'react'
import { api } from '../api'
import type { Employee } from '../types'

const GOALS = [
  'Connect with someone outside my team',
  'Ask my manager about growth',
  'Learn a new skill',
  'Contribute to an office or online event',
  'Find a policy or process answer',
  'Welcome or support a new joiner',
]

export function CheckinDialog({
  employee,
  onClose,
}: {
  employee: Employee
  onClose: () => void
}) {
  const [workMode, setWorkMode] = useState('Hybrid')
  const [goal, setGoal] = useState(GOALS[0])
  const [note, setNote] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    const res = await api.post<{ newly_earned_stamps: string[] }>('/checkins', {
      employee_id: employee.id,
      work_mode: workMode,
      goal,
      note,
    })
    setSaving(false)
    setResult(
      `Weekly intention saved. Focus: ${goal}` +
        (res.newly_earned_stamps.length ? ` — new stamp(s): ${res.newly_earned_stamps.join(', ')}` : ''),
    )
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Weekly check-in</h2>
        <p className="muted">A lightweight nudge, not an attendance or productivity score.</p>
        {result ? (
          <>
            <div className="callout" style={{ marginTop: 10 }}>{result}</div>
            <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={onClose}>
              Done
            </button>
          </>
        ) : (
          <>
            <div className="field">
              <label>Work arrangement this week</label>
              <select value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                <option>Hybrid</option>
                <option>WFH / Remote</option>
                <option>In-office</option>
              </select>
            </div>
            <div className="field">
              <label>One thing you want to make progress on</label>
              <select value={goal} onChange={(e) => setGoal(e.target.value)}>
                {GOALS.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Optional note</label>
              <textarea
                placeholder="What would make this week useful for you?"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
            </div>
            <button className="btn btn-primary" disabled={saving} onClick={save}>
              {saving ? 'Saving…' : 'Save my weekly intention'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
