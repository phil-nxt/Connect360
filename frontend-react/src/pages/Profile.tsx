import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, FullProfile } from '../types'

interface Privacy {
  discoverable: number
  show_location: number
  show_skills: number
  show_in_directory: number
}

export function Profile({ employee }: { employee: Employee }) {
  const [profile, setProfile] = useState<FullProfile | null>(null)
  const [privacy, setPrivacy] = useState<Privacy | null>(null)
  const [skillsOffer, setSkillsOffer] = useState('')
  const [skillsDevelop, setSkillsDevelop] = useState('')
  const [interests, setInterests] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setSaved(false)
    api.get<FullProfile>(`/employees/${employee.id}`).then((p) => {
      setProfile(p)
      setSkillsOffer(p.skills_offer.join(', '))
      setSkillsDevelop(p.skills_develop.join(', '))
      setInterests(p.interests.join(', '))
    })
    api.get<Privacy>(`/employees/${employee.id}/privacy`).then(setPrivacy)
  }, [employee.id])

  const saveProfile = async () => {
    await api.put(`/employees/${employee.id}/profile`, {
      skills_offer: skillsOffer.split(',').map((s) => s.trim()).filter(Boolean),
      skills_develop: skillsDevelop.split(',').map((s) => s.trim()).filter(Boolean),
      interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
    })
    setSaved(true)
  }

  const togglePrivacy = async (field: keyof Privacy) => {
    if (!privacy) return
    const next = { ...privacy, [field]: privacy[field] ? 0 : 1 }
    setPrivacy(next)
    await api.put(`/employees/${employee.id}/privacy`, { [field]: !!next[field] })
  }

  if (!profile || !privacy) return <p className="muted">Loading profile…</p>

  return (
    <div>
      <h1>My Profile & Privacy</h1>
      <p className="muted">You control what's discoverable. Nothing here is used to rank or judge you.</p>

      <div className="card">
        <h2>{profile.name}</h2>
        <p className="muted">{profile.role_title} · {profile.department} · {profile.location} · {profile.work_mode}</p>

        <div className="field" style={{ marginTop: 14 }}>
          <label>Skills I can offer (comma-separated)</label>
          <input value={skillsOffer} onChange={(e) => setSkillsOffer(e.target.value)} />
        </div>
        <div className="field">
          <label>Skills I want to develop</label>
          <input value={skillsDevelop} onChange={(e) => setSkillsDevelop(e.target.value)} />
        </div>
        <div className="field">
          <label>Interests</label>
          <input value={interests} onChange={(e) => setInterests(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={saveProfile}>Save profile</button>
        {saved && <span className="tag green" style={{ marginLeft: 10 }}>Saved</span>}
      </div>

      <div className="card">
        <h2>Privacy & consent</h2>
        {(
          [
            ['discoverable', 'Show me as discoverable for matches'],
            ['show_location', 'Show my location to others'],
            ['show_skills', 'Show my skills to others'],
            ['show_in_directory', 'List me in the company directory'],
          ] as [keyof Privacy, string][]
        ).map(([field, label]) => (
          <label key={field} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, fontWeight: 400 }}>
            <input
              type="checkbox"
              style={{ width: 'auto' }}
              checked={!!privacy[field]}
              onChange={() => togglePrivacy(field)}
            />
            {label}
          </label>
        ))}
      </div>
    </div>
  )
}
