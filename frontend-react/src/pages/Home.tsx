import { useEffect, useRef, useState } from 'react'
import { api, mediaUrl } from '../api'
import type { Employee, MediaItem, Opportunity, Passport } from '../types'
import { StatCard, XpBar, levelInfo } from '../components/Widgets'
import { useNarration } from '../useNarration'

const TYPE_ICON: Record<Opportunity['type'], string> = { mentor: '🤝', community: '🌐', mission: '◈' }
const TYPE_LABEL: Record<Opportunity['type'], string> = { mentor: 'Mentor match', community: 'Community', mission: 'Mission' }
const MAX_PHOTO_BYTES = 8 * 1024 * 1024
const MAX_VIDEO_BYTES = 60 * 1024 * 1024

function timeAgo(createdAt: string): string {
  const then = new Date(createdAt.replace(' ', 'T') + 'Z').getTime()
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export function Home({ employee }: { employee: Employee }) {
  const [connections, setConnections] = useState<number | null>(null)
  const [passport, setPassport] = useState<Passport | null>(null)
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [copied, setCopied] = useState(false)
  const [media, setMedia] = useState<MediaItem[]>([])
  const [activeMedia, setActiveMedia] = useState<MediaItem | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploading, setUploading] = useState<'photo' | 'video' | null>(null)
  const [caption, setCaption] = useState('')
  const [burstId, setBurstId] = useState<number | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const loadMedia = () =>
    api
      .get<{ media: MediaItem[] }>(`/media-feed?viewer_employee_id=${employee.id}`)
      .then((r) => setMedia(r.media))
      .catch(() => {})

  useEffect(() => {
    api.get<{ count: number }>(`/employees/${employee.id}/connections`).then((r) => setConnections(r.count)).catch(() => {})
    api.get<Passport>(`/employees/${employee.id}/passport`).then(setPassport).catch(() => {})
    loadMedia()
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

  const handleUpload = async (kind: 'photo' | 'video', file: File | undefined) => {
    if (!file) return
    setUploadError(null)
    const maxBytes = kind === 'photo' ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES
    if (file.size > maxBytes) {
      setUploadError(`That ${kind} is over the ${Math.round(maxBytes / (1024 * 1024))}MB limit.`)
      return
    }
    setUploading(kind)
    try {
      const result = await api.upload<{ storage_location?: string }>(`/employees/${employee.id}/${kind}`, file, { caption })
      if (result.storage_location) console.info(`Uploaded to: ${result.storage_location}`)
      setCaption('')
      await loadMedia()
    } catch (e) {
      setUploadError((e as Error).message)
    } finally {
      setUploading(null)
    }
  }

  const toggleLike = async (item: MediaItem) => {
    const wasLiked = item.liked_by_me
    setMedia((prev) =>
      prev.map((m) =>
        m.id === item.id
          ? { ...m, liked_by_me: !wasLiked, like_count: (m.like_count ?? 0) + (wasLiked ? -1 : 1) }
          : m,
      ),
    )
    if (!wasLiked) {
      setBurstId(item.id)
      setTimeout(() => setBurstId(null), 700)
    }
    try {
      await api.post<{ liked_by_me: boolean; like_count: number }>(
        `/media/${item.id}/like?employee_id=${employee.id}`,
      )
    } catch {
      await loadMedia()
    }
  }

  return (
    <div className="home-page">
      <input ref={photoInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleUpload('photo', e.target.files?.[0])} />
      <input ref={videoInputRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={(e) => handleUpload('video', e.target.files?.[0])} />

      <div className="home-composer">
        <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
          <div className="avatar home-composer-avatar">{employee.avatar_initials}</div>
          <textarea
            className="home-composer-input"
            placeholder={`Share an update, ${employee.name.split(' ')[0]}…`}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={1}
          />
        </div>
        <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
          <button className="home-composer-action" disabled={uploading === 'photo'} onClick={() => photoInputRef.current?.click()}>
            <span className="home-composer-action-icon photo">🖼️</span>
            <span>{uploading === 'photo' ? 'Uploading…' : 'Photo'}</span>
          </button>
          <button className="home-composer-action" disabled={uploading === 'video'} onClick={() => videoInputRef.current?.click()}>
            <span className="home-composer-action-icon video">🎬</span>
            <span>{uploading === 'video' ? 'Uploading…' : 'Video'}</span>
          </button>
        </div>
      </div>
      {uploadError && <div className="callout callout-error" role="alert">⚠ {uploadError}</div>}

      <div className="home-feed-personalized-note">
        <span>✨</span> Sorted for you — boosted by your department, interests and recent activity.
      </div>

      <div className="home-post-list">
        {media.length === 0 ? (
          <div className="home-media-empty-note">No updates yet — be the first to share one above.</div>
        ) : (
          media.map((m) => (
            <div key={m.id} className="card home-post-card">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div className="row" style={{ gap: 10 }}>
                  <div className="avatar home-post-avatar">{m.avatar_initials ?? m.employee_name?.slice(0, 2)}</div>
                  <div>
                    <b>{m.employee_name}</b>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {[m.role_title, m.department].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </div>
                <span className="muted" style={{ fontSize: 12 }}>{timeAgo(m.created_at)}</span>
              </div>

              {m.caption && <p className="home-post-caption">{m.caption}</p>}

              <div className="home-post-media" onClick={() => setActiveMedia(m)}>
                {m.media_type === 'photo' ? (
                  <img src={mediaUrl(m.url)} alt={m.original_name ?? 'Photo'} />
                ) : (
                  <video src={mediaUrl(m.url)} controls />
                )}
              </div>

              <div className="home-post-actions">
                <button
                  className={`home-post-like ${m.liked_by_me ? 'liked' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleLike(m)
                  }}
                >
                  {burstId === m.id && <span className="like-burst">💖</span>}
                  {m.liked_by_me ? '❤️' : '🤍'} {m.like_count ?? 0}
                </button>
              </div>
            </div>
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
