import { useEffect, useRef, useState } from 'react'
import { api, mediaUrl } from '../api'
import type { Employee, Experience, FullProfile, MediaItem } from '../types'

interface Privacy {
  discoverable: number
  show_location: number
  show_skills: number
  show_in_directory: number
}

const MAX_PHOTO_BYTES = 8 * 1024 * 1024
const MAX_VIDEO_BYTES = 60 * 1024 * 1024

export function Profile({ employee }: { employee: Employee }) {
  const [profile, setProfile] = useState<FullProfile | null>(null)
  const [privacy, setPrivacy] = useState<Privacy | null>(null)
  const [skillsOffer, setSkillsOffer] = useState('')
  const [skillsDevelop, setSkillsDevelop] = useState('')
  const [interests, setInterests] = useState('')
  const [saved, setSaved] = useState(false)

  const [media, setMedia] = useState<MediaItem[]>([])
  const [mediaError, setMediaError] = useState<string | null>(null)
  const [uploading, setUploading] = useState<'photo' | 'video' | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const [experiences, setExperiences] = useState<Experience[]>([])
  const [expError, setExpError] = useState<string | null>(null)
  const [expSaving, setExpSaving] = useState(false)
  const [expForm, setExpForm] = useState({ title: '', company: '', start_date: '', end_date: '', description: '' })

  const loadMedia = () => api.get<{ media: MediaItem[] }>(`/employees/${employee.id}/media`).then((r) => setMedia(r.media))
  const loadExperiences = () => api.get<{ experiences: Experience[] }>(`/employees/${employee.id}/experiences`).then((r) => setExperiences(r.experiences))

  useEffect(() => {
    setSaved(false)
    api.get<FullProfile>(`/employees/${employee.id}`).then((p) => {
      setProfile(p)
      setSkillsOffer(p.skills_offer.join(', '))
      setSkillsDevelop(p.skills_develop.join(', '))
      setInterests(p.interests.join(', '))
    })
    api.get<Privacy>(`/employees/${employee.id}/privacy`).then(setPrivacy)
    loadMedia()
    loadExperiences()
  }, [employee.id]) // eslint-disable-line react-hooks/exhaustive-deps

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

  const handleUpload = async (kind: 'photo' | 'video', file: File | undefined) => {
    if (!file) return
    setMediaError(null)
    const maxBytes = kind === 'photo' ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES
    if (file.size > maxBytes) {
      setMediaError(`That ${kind} is over the ${Math.round(maxBytes / (1024 * 1024))}MB limit.`)
      return
    }
    setUploading(kind)
    try {
      const result = await api.upload<{ storage_location?: string }>(`/employees/${employee.id}/${kind}`, file)
      if (result.storage_location) console.info(`Uploaded to: ${result.storage_location}`)
      await loadMedia()
    } catch (e) {
      setMediaError((e as Error).message)
    } finally {
      setUploading(null)
    }
  }

  const deleteMedia = async (item: MediaItem) => {
    if (!window.confirm('Delete this media? This also removes it from the shared feed and storage.')) return
    setDeletingId(item.id)
    setMediaError(null)
    try {
      await api.delete(`/employees/${employee.id}/media/${item.id}`)
      await loadMedia()
    } catch (e) {
      setMediaError((e as Error).message)
    } finally {
      setDeletingId(null)
    }
  }

  const addExperience = async () => {
    setExpError(null)
    if (!expForm.title.trim() || !expForm.company.trim() || !expForm.start_date.trim()) {
      setExpError('Title, company, and start date are required.')
      return
    }
    setExpSaving(true)
    try {
      await api.post(`/employees/${employee.id}/experiences`, {
        title: expForm.title.trim(),
        company: expForm.company.trim(),
        start_date: expForm.start_date.trim(),
        end_date: expForm.end_date.trim() || null,
        description: expForm.description.trim(),
      })
      setExpForm({ title: '', company: '', start_date: '', end_date: '', description: '' })
      await loadExperiences()
    } catch (e) {
      setExpError((e as Error).message)
    } finally {
      setExpSaving(false)
    }
  }

  if (!profile || !privacy) return <p className="muted">Loading profile…</p>

  const photos = media.filter((m) => m.media_type === 'photo')
  const videos = media.filter((m) => m.media_type === 'video')
  const coverPhoto = photos[0]

  return (
    <div>
      <h1>My Profile & Privacy</h1>
      <p className="muted">You control what's discoverable. Nothing here is used to rank or judge you.</p>

      <div className="card profile-banner-card">
        <div className="profile-banner-identity">
          {coverPhoto ? (
            <img className="profile-photo" src={mediaUrl(coverPhoto.url ?? '')} alt={profile.name} />
          ) : (
            <div className="avatar profile-photo-fallback">{profile.avatar_initials}</div>
          )}
          <div>
            <h2 style={{ marginBottom: 2 }}>{profile.name}</h2>
            <p className="muted" style={{ margin: 0 }}>{profile.role_title} · {profile.department} · {profile.location} · {profile.work_mode}</p>
          </div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <input ref={photoInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleUpload('photo', e.target.files?.[0])} />
          <button className="btn btn-secondary" disabled={uploading === 'photo'} onClick={() => photoInputRef.current?.click()}>
            {uploading === 'photo' ? 'Uploading…' : '📷 Upload profile photo'}
          </button>
        </div>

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
        <h2>Experience</h2>
        <p className="muted">Posts here are screened against a content guardrail before saving — hate speech, harassment, slurs, or sexual content won't be allowed on a professional platform.</p>

        {expError && <div className="callout callout-error" role="alert" style={{ marginTop: 10 }}>⚠ {expError}</div>}

        <div className="row">
          <div className="field" style={{ flex: 2, minWidth: 160 }}>
            <label>Title</label>
            <input value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} placeholder="e.g. Senior Analyst" />
          </div>
          <div className="field" style={{ flex: 2, minWidth: 160 }}>
            <label>Company</label>
            <input value={expForm.company} onChange={(e) => setExpForm({ ...expForm, company: e.target.value })} placeholder="e.g. Dentsu" />
          </div>
          <div className="field" style={{ flex: 1, minWidth: 120 }}>
            <label>Start date</label>
            <input type="month" value={expForm.start_date} onChange={(e) => setExpForm({ ...expForm, start_date: e.target.value })} />
          </div>
          <div className="field" style={{ flex: 1, minWidth: 120 }}>
            <label>End date (optional)</label>
            <input type="month" value={expForm.end_date} onChange={(e) => setExpForm({ ...expForm, end_date: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label>Description</label>
          <input value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} placeholder="What did you work on?" />
        </div>
        <button className="btn btn-primary" disabled={expSaving} onClick={addExperience}>
          {expSaving ? 'Posting…' : 'Add experience'}
        </button>

        <div className="experience-timeline" style={{ marginTop: 18 }}>
          {experiences.length === 0 && <p className="muted">No experience entries yet.</p>}
          {experiences.map((exp) => (
            <div key={exp.id} className="experience-item">
              <div className="experience-item-dot" />
              <div>
                <div style={{ fontWeight: 700 }}>{exp.title}</div>
                <div className="muted">{exp.company} · {exp.start_date} – {exp.end_date || 'Present'}</div>
                {exp.description && <p style={{ marginTop: 4 }}>{exp.description}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Media</h2>
        <p className="muted">Share photos and short videos from projects, events, or your work — visible on your profile.</p>

        {mediaError && <div className="callout callout-error" role="alert" style={{ marginTop: 10 }}>⚠ {mediaError}</div>}

        <div className="row" style={{ marginTop: 10 }}>
          <input ref={videoInputRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={(e) => handleUpload('video', e.target.files?.[0])} />
          <button className="btn btn-secondary" disabled={uploading === 'photo'} onClick={() => photoInputRef.current?.click()}>
            {uploading === 'photo' ? 'Uploading…' : '🖼️ Add photo'}
          </button>
          <button className="btn btn-secondary" disabled={uploading === 'video'} onClick={() => videoInputRef.current?.click()}>
            {uploading === 'video' ? 'Uploading…' : '🎬 Add video'}
          </button>
        </div>

        {photos.length > 0 && (
          <div className="media-grid" style={{ marginTop: 14 }}>
            {photos.map((m) => (
              <div key={m.id} className="media-grid-cell">
                <img className="media-grid-item" src={mediaUrl(m.url ?? '')} alt={m.original_name ?? 'Profile photo'} />
                <button
                  className="media-grid-delete"
                  disabled={deletingId === m.id}
                  onClick={() => deleteMedia(m)}
                  title="Delete photo"
                >
                  {deletingId === m.id ? '…' : '🗑'}
                </button>
                {m.storage_location && (
                  <div className="media-grid-location" title={m.storage_location}>
                    {m.storage_location}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {videos.length > 0 && (
          <div className="media-grid" style={{ marginTop: 14 }}>
            {videos.map((m) => (
              <div key={m.id} className="media-grid-cell">
                <video className="media-grid-item" src={mediaUrl(m.url ?? '')} controls />
                <button
                  className="media-grid-delete"
                  disabled={deletingId === m.id}
                  onClick={() => deleteMedia(m)}
                  title="Delete video"
                >
                  {deletingId === m.id ? '…' : '🗑'}
                </button>
                {m.storage_location && (
                  <div className="media-grid-location" title={m.storage_location}>
                    {m.storage_location}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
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
