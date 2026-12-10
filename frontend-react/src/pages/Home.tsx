import { useEffect, useState } from 'react'
import { api, mediaUrl } from '../api'
import type { Employee, MediaItem, Opportunity, Passport } from '../types'
import type { PageKey } from '../nav'
import { StatCard, XpBar, levelInfo } from '../components/Widgets'
import { useNarration } from '../useNarration'

const TYPE_ICON: Record<Opportunity['type'], string> = { mentor: '🤝', community: '🌐', mission: '◈' }
const TYPE_LABEL: Record<Opportunity['type'], string> = { mentor: 'Mentor match', community: 'Community', mission: 'Mission' }

export function Home({ employee, onNavigate }: { employee: Employee; onNavigate: (page: PageKey) => void }) {
  const [connections, setConnections] = useState<number | null>(null)
  const [passport, setPassport] = useState<Passport | null>(null)
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [copied, setCopied] = useState(false)
  const [media, setMedia] = useState<MediaItem[]>([])
  const [activeMedia, setActiveMedia] = useState<MediaItem | null>(null)

  useEffect(() => {
    api.get<{ count: number }>(`/employees/${employee.id}/connections`).then((r) => setConnections(r.count)).catch(() => {})
    api.get<Passport>(`/employees/${employee.id}/passport`).then(setPassport).catch(() => {})
    api.get<{ media: MediaItem[] }>('/media-feed').then((r) => setMedia(r.media)).catch(() => {})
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
      <div className="home-media-strip">
        {media.length === 0 ? (
          <button className="home-media-empty" onClick={() => onNavigate('profile')}>
            <span className="home-media-empty-logo">
              <span className="brandmark home-media-empty-mark">C</span>
              <span className="home-media-empty-badge">+</span>
            </span>
            <span className="home-media-empty-text">
              <b>Add your first photo or video</b>
              <small>Show up front and center on Connect360</small>
            </span>
          </button>
        ) : (
          media.map((m) => (
            <button key={m.id} className="home-media-thumb" onClick={() => setActiveMedia(m)} title={m.employee_name}>
              {m.media_type === 'photo' ? (
                <img src={mediaUrl(m.url)} alt={m.original_name ?? 'Photo'} />
              ) : (
                <>
                  <video src={mediaUrl(m.url)} muted />
                  <span className="home-media-thumb-play">▶</span>
                </>
              )}
              {m.employee_name && <span className="home-media-thumb-by">{m.employee_name.split(' ')[0]}</span>}
            </button>
          ))
        )}
      </div>

      {activeMedia && (
        <div className="modal-overlay" onClick={() => setActiveMedia(null)}>
          <div className="modal home-media-modal" onClick={(e) => e.stopPropagation()}>
            {activeMedia.employee_name && <div className="muted" style={{ marginBottom: 8 }}>Posted by {activeMedia.employee_name}</div>}
            {activeMedia.media_type === 'photo' ? (
              <img src={mediaUrl(activeMedia.url)} alt={activeMedia.original_name ?? 'Photo'} />
            ) : (
              <video src={mediaUrl(activeMedia.url)} controls autoPlay />
            )}
            <button className="btn btn-secondary" style={{ marginTop: 14 }} onClick={() => setActiveMedia(null)}>
              Close
            </button>
          </div>
        </div>
      )}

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
