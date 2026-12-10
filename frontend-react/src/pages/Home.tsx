import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Opportunity, Passport } from '../types'
import { StatCard, XpBar, levelInfo } from '../components/Widgets'
import { useNarration } from '../useNarration'

const TYPE_ICON: Record<Opportunity['type'], string> = { mentor: '🤝', community: '🌐', mission: '◈' }
const TYPE_LABEL: Record<Opportunity['type'], string> = { mentor: 'Mentor match', community: 'Community', mission: 'Mission' }

export function Home({ employee }: { employee: Employee }) {
  const [connections, setConnections] = useState<number | null>(null)
  const [passport, setPassport] = useState<Passport | null>(null)
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    api.get<{ count: number }>(`/employees/${employee.id}/connections`).then((r) => setConnections(r.count)).catch(() => {})
    api.get<Passport>(`/employees/${employee.id}/passport`).then(setPassport).catch(() => {})
    api
      .get<{ mentors: Opportunity[]; communities: Opportunity[]; missions: Opportunity[] }>(
        `/employees/${employee.id}/opportunities`,
      )
      .then((r) =>
        setOpportunities([
          ...(r.mentors ?? []).slice(0, 1),
          ...(r.communities ?? []).slice(0, 1),
          ...(r.missions ?? []).slice(0, 1),
        ]),
      )
      .catch(() => {})
  }, [employee.id])

  const top = opportunities[0]
  const fallback = top
    ? `${top.title} — ${top.why.join(', ')}`
    : 'Keep exploring — new matches appear as more colleagues join.'
  const narrated = useNarration(
    top ? `In one warm, upbeat sentence, tell ${employee.name} why this recommendation fits them: "${top.title}" because ${top.why.join(', ')}.` : null,
    fallback,
  )

  const level = levelInfo(passport?.xp ?? 0)

  const shareStats = async () => {
    const text = `I'm ${level.icon} ${level.name} on Connect360 — ${connections ?? 0} connections, ${passport?.xp ?? 0} XP, ${passport?.earned.length ?? 0} stamps earned. ${level.sub}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // clipboard permission denied — still show the summary was ready, nothing to recover
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="home-page">
      <div className="profile-hero">
        <div className="profile-hero-top">
          <div className="avatar profile-hero-avatar">{employee.avatar_initials}</div>
          <div className="profile-hero-id">
            <div className="profile-hero-name">{employee.name}</div>
            <div className="profile-hero-handle">@{employee.name.toLowerCase().replace(/\s+/g, '.')} · {employee.role_title}</div>
            <span className="tag gold profile-hero-level">{level.icon} {level.name}</span>
          </div>
          <button className="btn btn-primary btn-arcade profile-hero-share" onClick={shareStats}>
            {copied ? '✓ Copied!' : '🔗 Share my stats'}
          </button>
        </div>
        <div style={{ marginTop: 14 }}>
          <XpBar xp={passport?.xp ?? 0} target={level.target} label={`${level.sub} · ${passport?.xp ?? 0} XP`} />
        </div>
        <p className="profile-hero-narration">{narrated}</p>
      </div>

      <div className="grid grid-3 home-stats">
        <StatCard num={connections ?? '—'} label="Active connections" icon="🤝" />
        <StatCard num={passport?.xp ?? '—'} label="Impact XP" icon="✧" />
        <StatCard num={passport?.earned.length ?? '—'} label="Stamps earned" icon="🏆" />
      </div>

      <div className="card">
        <h2>Recommended for you</h2>
        {opportunities.length === 0 && <p className="muted">No open recommendations right now — check back soon.</p>}
        {opportunities.map((o, i) => (
          <div key={i} className="feed-item">
            <div className="feed-item-icon">{TYPE_ICON[o.type]}</div>
            <div style={{ flex: 1 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 700 }}>{o.title}</div>
                <span className="tag">{TYPE_LABEL[o.type]}</span>
              </div>
              <div className="reason">{o.why.join(' · ')}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
