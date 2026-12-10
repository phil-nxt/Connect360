import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import type { Employee, FullProfile, Match } from '../types'
import { MatchRing } from '../components/Widgets'

// Demo-only sample postings. Connect360 has no real IJP system wired up yet —
// each "View posting" link is a placeholder until that integration exists.
const SAMPLE_POSTINGS: { title: string; department: string; location: string; skills: string[] }[] = [
  { title: 'Senior Strategy Lead', department: 'Strategy', location: 'Remote', skills: ['Stakeholder management', 'Workshop facilitation', 'Client storytelling'] },
  { title: 'Data & Analytics Manager', department: 'Data', location: 'Hybrid', skills: ['SQL', 'Experiment design', 'Data storytelling'] },
  { title: 'Creative Technologist', department: 'Creative', location: 'Office', skills: ['Prototyping', 'Generative AI tools', 'Motion design'] },
  { title: 'Media Partnerships Lead', department: 'Media', location: 'Remote', skills: ['Negotiation', 'Partner strategy', 'Market analysis'] },
]

export function CareerPaths({ employee }: { employee: Employee }) {
  const [profile, setProfile] = useState<FullProfile | null>(null)
  const [candidates, setCandidates] = useState<Match[]>([])
  const [roleModelId, setRoleModelId] = useState<number | null>(null)

  useEffect(() => {
    api.get<FullProfile>(`/employees/${employee.id}`).then(setProfile)
    api.get<{ matches: Match[] }>(`/employees/${employee.id}/matches?limit=8`).then((r) => setCandidates(r.matches))
  }, [employee.id])

  const roleModel = candidates.find((c) => c.employee_id === roleModelId) ?? candidates[0] ?? null

  const skillGaps = useMemo(() => {
    if (!roleModel || !profile) return []
    const have = new Set(profile.skills_offer.map((s) => s.toLowerCase()))
    return roleModel.skills_offer.filter((s) => !have.has(s.toLowerCase()))
  }, [roleModel, profile])

  const relatedPostings = useMemo(() => {
    if (!roleModel) return SAMPLE_POSTINGS
    return [...SAMPLE_POSTINGS].sort((a, b) => {
      const aMatch = a.department === roleModel.department ? -1 : 0
      const bMatch = b.department === roleModel.department ? -1 : 0
      return aMatch - bMatch
    })
  }, [roleModel])

  if (!profile) return <p className="muted">Loading career guidance…</p>

  return (
    <div>
      <h1>Career Paths</h1>
      <p className="muted">
        Pick someone whose career you'd like to grow toward, see the skill gap between you, and
        browse postings that match that direction.
      </p>

      <div className="card">
        <h2>Who do you want to become like?</h2>
        {candidates.length === 0 && <p className="muted">No role-model suggestions yet — check back after your next match refresh.</p>}
        <div className="grid grid-3">
          {candidates.map((c) => (
            <button
              key={c.employee_id}
              className={`card role-model-card ${roleModel?.employee_id === c.employee_id ? 'selected' : ''}`}
              onClick={() => setRoleModelId(c.employee_id)}
              style={{ textAlign: 'left', cursor: 'pointer', margin: 0 }}
            >
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{c.name}</div>
                  <div className="muted">{c.role_title}</div>
                  <div className="muted">{c.department}</div>
                </div>
                <MatchRing percent={c.score_percent} size={40} />
              </div>
              {c.is_mentor && <span className="tag green">⭐ Mentor</span>}
            </button>
          ))}
        </div>
      </div>

      {roleModel && (
        <div className="card">
          <h2>Skills to grow toward {roleModel.name}</h2>
          {skillGaps.length === 0 ? (
            <p className="muted">You already share every listed skill with {roleModel.name} — nice work. Try picking a different role model to stretch further.</p>
          ) : (
            <>
              <p className="muted">
                {roleModel.name} ({roleModel.role_title}) lists these skills that aren't yet on your profile:
              </p>
              <div style={{ marginTop: 8 }}>
                {skillGaps.map((s) => (
                  <span className="tag blue" key={s}>{s}</span>
                ))}
              </div>
              <div className="callout" style={{ marginTop: 14 }}>
                💡 Add a learning goal for one of these on your Profile page, or request a mentoring
                session with {roleModel.name} from Growth & Manager Connect to build it faster.
              </div>
            </>
          )}
        </div>
      )}

      <div className="card">
        <h2>Internal Job Postings (IJP)</h2>
        <p className="muted">
          Sample postings for this workshop — sorted toward {roleModel ? roleModel.department : 'your'} roles.
          These aren't connected to a real IJP system yet, so links are demo placeholders.
        </p>
        {relatedPostings.map((p) => (
          <div key={p.title} className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', paddingBottom: 10, marginBottom: 10 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700 }}>{p.title}</div>
              <div className="muted">{p.department} · {p.location}</div>
              <div style={{ marginTop: 4 }}>
                {p.skills.map((s) => (
                  <span className="skill" key={s}>{s}</span>
                ))}
              </div>
            </div>
            <a
              className="btn btn-secondary"
              href="#"
              onClick={(e) => e.preventDefault()}
              title="Demo placeholder — wire this up to your real IJP portal"
            >
              View posting ↗
            </a>
          </div>
        ))}
      </div>
    </div>
  )
}
