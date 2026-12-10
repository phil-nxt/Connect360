import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import type { Employee, FullProfile, Match, Opportunity } from '../types'
import type { PageKey } from '../nav'
import { MatchRing } from '../components/Widgets'

const TYPE_META: Record<Opportunity['type'], { icon: string; tag: string; tagClass: string; label: string }> = {
  mentor: { icon: '🧠', tag: 'Mentoring', tagClass: 'blue', label: 'Learn' },
  community: { icon: '🤝', tag: 'Community', tagClass: 'green', label: 'Community' },
  mission: { icon: '🚀', tag: 'Shared mission', tagClass: 'orange', label: 'Mission' },
}

const CATEGORY_CHIPS: { key: Opportunity['type'] | 'All'; label: string }[] = [
  { key: 'All', label: 'All' },
  { key: 'mentor', label: 'Learn' },
  { key: 'community', label: 'Community' },
  { key: 'mission', label: 'Mission' },
]

// Demo-only sample postings. Connect360 has no real IJP system wired up yet —
// each "View posting" link is a placeholder until that integration exists.
const SAMPLE_POSTINGS: { title: string; department: string; location: string; skills: string[] }[] = [
  { title: 'Senior Strategy Lead', department: 'Strategy', location: 'Remote', skills: ['Stakeholder management', 'Workshop facilitation', 'Client storytelling'] },
  { title: 'Data & Analytics Manager', department: 'Data', location: 'Hybrid', skills: ['SQL', 'Experiment design', 'Data storytelling'] },
  { title: 'Creative Technologist', department: 'Creative', location: 'Office', skills: ['Prototyping', 'Generative AI tools', 'Motion design'] },
  { title: 'Media Partnerships Lead', department: 'Media', location: 'Remote', skills: ['Negotiation', 'Partner strategy', 'Market analysis'] },
]

function describe(o: Opportunity): string {
  const target = o.target as Record<string, unknown>
  if (o.type === 'mentor') {
    return `Learn from ${target.name as string}, ${target.role_title as string} in ${target.department as string}.`
  }
  if (o.type === 'community') {
    return (target.description as string) ?? 'A community of colleagues with shared interests.'
  }
  return (target.description as string) ?? 'A short, time-bound collaboration you can contribute to.'
}

function actionLabel(o: Opportunity): string {
  if (o.type === 'mentor') return "I'm interested"
  if (o.type === 'community') return 'Join circle'
  return 'View mission'
}

export function Opportunities({
  employee,
  onNavigate,
}: {
  employee: Employee
  onNavigate: (page: PageKey) => void
}) {
  const [tab, setTab] = useState<'discover' | 'career'>('discover')
  const [category, setCategory] = useState<Opportunity['type'] | 'All'>('All')
  const [data, setData] = useState<{ mentors: Opportunity[]; communities: Opportunity[]; missions: Opportunity[] } | null>(null)
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set())
  const [exploredKeys, setExploredKeys] = useState<Set<string>>(new Set())

  const [profile, setProfile] = useState<FullProfile | null>(null)
  const [candidates, setCandidates] = useState<Match[]>([])
  const [roleModelId, setRoleModelId] = useState<number | null>(null)

  useEffect(() => {
    api
      .get<{ mentors: Opportunity[]; communities: Opportunity[]; missions: Opportunity[] }>(
        `/employees/${employee.id}/opportunities`,
      )
      .then(setData)
    api.get<FullProfile>(`/employees/${employee.id}`).then(setProfile)
    api.get<{ matches: Match[] }>(`/employees/${employee.id}/matches?limit=8`).then((r) => setCandidates(r.matches))
  }, [employee.id])

  const roleModel = candidates.find((c) => c.employee_id === roleModelId) ?? candidates[0] ?? null

  const skillGaps = useMemo(() => {
    if (!roleModel || !profile) return []
    const have = new Set(profile.skills_offer.map((s) => s.toLowerCase()))
    return roleModel.skills_offer.filter((s) => !have.has(s.toLowerCase()))
  }, [roleModel, profile])

  const skillOverlapPercent = useMemo(() => {
    if (!roleModel || roleModel.skills_offer.length === 0) return 100
    return Math.round(((roleModel.skills_offer.length - skillGaps.length) / roleModel.skills_offer.length) * 100)
  }, [roleModel, skillGaps])

  const relatedPostings = useMemo(() => {
    if (!roleModel) return SAMPLE_POSTINGS
    return [...SAMPLE_POSTINGS].sort((a, b) => {
      const aMatch = a.department === roleModel.department ? -1 : 0
      const bMatch = b.department === roleModel.department ? -1 : 0
      return aMatch - bMatch
    })
  }, [roleModel])

  if (!data || !profile) return <p className="muted">Scanning the radar for opportunities…</p>

  const allItems: Opportunity[] = [...data.mentors, ...data.communities, ...data.missions]
  const items = allItems.filter((o) => category === 'All' || o.type === category)
  const exploredInView = items.filter((o) => exploredKeys.has(`${o.type}-${o.title}`)).length
  const radarCleared = items.length > 0 && exploredInView >= items.length

  const act = async (o: Opportunity, key: string) => {
    setExploredKeys((prev) => new Set(prev).add(key))
    if (o.type === 'mentor') {
      await api.post('/connections/request', {
        requester_id: employee.id,
        recipient_id: (o.target as { id: number }).id,
        reason: 'Mentoring / learning exchange',
        note: '',
      })
      setDoneIds((prev) => new Set(prev).add(key))
    } else if (o.type === 'community') {
      await api.post(`/communities/${(o.target as { id: number }).id}/join`, { employee_id: employee.id })
      setDoneIds((prev) => new Set(prev).add(key))
    } else {
      onNavigate('missions')
    }
  }

  return (
    <div>
      <h1>Opportunity Radar</h1>
      <p className="muted">
        Discover mentors, communities and missions matched to you, then see how each one grows your career.
      </p>

      <div className="card radarcard">
        <div className="radar">
          <i />
          <b style={{ top: '22%', left: '60%' }} />
          <b style={{ top: '62%', left: '28%', animationDelay: '.8s' }} />
          <b style={{ top: '48%', left: '72%', animationDelay: '1.6s' }} />
          <b style={{ top: '30%', left: '30%', animationDelay: '2.2s' }} />
        </div>
        <div>
          <h2 style={{ margin: '0 0 4px' }}>Scanning for you…</h2>
          <p className="muted" style={{ margin: '0 0 8px' }}>
            {items.length === 0
              ? 'No open recommendations right now — check back soon.'
              : `${exploredInView} of ${items.length} ${category === 'All' ? 'opportunities' : TYPE_META[category].label.toLowerCase()} explored${radarCleared ? ' · Radar cleared! 🏆' : ''}`}
          </p>
          <div className="progress-track">
            <span
              className="progress-fill"
              style={{ width: `${items.length ? Math.round((exploredInView / items.length) * 100) : 0}%` }}
            />
          </div>
          {tab === 'discover' && (
            <div className="chip-row" style={{ justifyContent: 'center' }}>
              {CATEGORY_CHIPS.map((c) => (
                <button key={c.key} className={`chip ${category === c.key ? 'active' : ''}`} onClick={() => setCategory(c.key)}>
                  {c.label}
                  <span className="count">{c.key === 'All' ? allItems.length : allItems.filter((o) => o.type === c.key).length}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="chip-row">
        <button className={`chip ${tab === 'discover' ? 'active' : ''}`} onClick={() => setTab('discover')}>
          ✦ Discover
        </button>
        <button className={`chip ${tab === 'career' ? 'active' : ''}`} onClick={() => setTab('career')}>
          🚀 Career growth
        </button>
      </div>

      {tab === 'discover' ? (
        <>
          {items.length === 0 ? (
            <div className="card">
              <p className="muted">No matching recommendations right now — try another category.</p>
            </div>
          ) : (
            <div className="grid grid-3">
              {items.map((o) => {
                const meta = TYPE_META[o.type]
                const key = `${o.type}-${o.title}`
                const done = doneIds.has(key)
                return (
                  <div key={key} className="card opp-card">
                    <div className="opp-pct">
                      <MatchRing percent={o.score_percent} size={44} />
                    </div>
                    <div className="opp-icon">{meta.icon}</div>
                    <span className={`tag ${meta.tagClass}`}>{meta.tag}</span>{' '}
                    <span className="tag gold">+XP</span>
                    <h3 style={{ margin: '12px 0 5px' }}>{o.title}</h3>
                    <p>{describe(o)}</p>
                    {o.why.length > 0 && <div className="suggested">Suggested because: {o.why[0]}</div>}
                    <div style={{ marginTop: 14 }}>
                      <button className="btn btn-primary" disabled={done} onClick={() => act(o, key)}>
                        {done ? 'Done' : actionLabel(o)}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="card">
            <h2>Who do you want to become like?</h2>
            <p className="muted">
              Pick a role model, see your skill-match radar against them, and browse postings that match that direction.
            </p>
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
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>Skill-match radar: you vs {roleModel.name}</h2>
                <MatchRing percent={skillOverlapPercent} size={54} />
              </div>
              {skillGaps.length === 0 ? (
                <p className="muted">You already share every listed skill with {roleModel.name} — nice work. Try picking a different role model to stretch further.</p>
              ) : (
                <>
                  <p className="muted">
                    {roleModel.name} ({roleModel.role_title}) lists these skills that aren't yet on your profile:
                  </p>
                  <div style={{ marginTop: 8 }}>
                    {skillGaps.map((s) => (
                      <span className="tag blue skill-gap-chip" key={s}>
                        {s} <span className="tag gold">+XP</span>
                      </span>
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
        </>
      )}
    </div>
  )
}
