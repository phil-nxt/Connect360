import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import type { Community, Employee } from '../types'

const CATEGORY_ICON: Record<string, string> = {
  'Hobby Clubs': '🎲',
  'AI & Innovation': '🤖',
  'Cross-functional': '🌐',
  Onboarding: '🌱',
  'CSR Activity': '🌍',
}

const CLUB_ICON: Record<string, string> = {
  'Photography Collective': '📷',
  'Book Lovers Lounge': '📚',
  'Runners & Cyclists Club': '🏃',
  'Board Game Nights': '🎲',
  'Home Cooks & Bakers': '🍰',
  'Music Makers Circle': '🎸',
  'Gardening & Plant Parents': '🪴',
  'Plantation Club': '🌳',
  'Social Responsibility Circle': '🤲',
  'Neighbourhood Cleanup Crew': '🧹',
  'Blood Donation & Health Camp Club': '🩸',
  'Education for All Volunteers': '📖',
  'Animal Welfare Club': '🐾',
  'Elderly Care Outreach': '👵',
  'Chess & Strategy Club': '♟️',
  'Movie Buffs Circle': '🎬',
  'Travel & Explorers Club': '✈️',
  'Sustainability & Zero-Waste Champions': '♻️',
  'Food Donation & Hunger Relief Drive': '🥫',
  'Women Empowerment Network': '💪',
  'Mental Health & Wellbeing Allies': '🧘',
  'Digital Literacy for Seniors': '💻',
  'Disaster Relief Response Team': '🚨',
  'Clean Water Access Initiative': '💧',
  'Financial Literacy for Communities': '💰',
  'Yoga & Mindfulness Circle': '🧘‍♀️',
  'Art & Sketching Studio': '🎨',
  'Podcast & Storytelling Club': '🎙️',
  'Weekend Hackers & Side Projects': '🛠️',
  'Tree Plantation & Urban Greening': '🌲',
  'Special Needs Support Circle': '🤝',
  'Road Safety & Civic Awareness Drive': '🚦',
  'E-Waste & Recycling Drive': '🔌',
  'Girl Child Education Fund': '🎓',
}

interface Accent {
  icon: string
  top: string
  tag: string
}

const ACCENTS: Accent[] = [
  { icon: 'linear-gradient(135deg, #ffe1ec, #ffd0e1)', top: 'linear-gradient(90deg, var(--pink), #ff8fb3)', tag: 'pink' },
  { icon: 'linear-gradient(135deg, #e9e0ff, #dcd0ff)', top: 'linear-gradient(90deg, var(--violet), #a98cf0)', tag: 'violet' },
  { icon: 'linear-gradient(135deg, #d8f9f5, #c2f3ec)', top: 'linear-gradient(90deg, var(--aqua), #7fe6de)', tag: 'aqua' },
  { icon: 'linear-gradient(135deg, #eefabf, #e2f79a)', top: 'linear-gradient(90deg, var(--lime), #cdef78)', tag: 'lime' },
  { icon: 'linear-gradient(135deg, #fff1cf, #ffe6a8)', top: 'linear-gradient(90deg, var(--gold), #ffd977)', tag: 'gold' },
]

const AVATAR_COLORS = ['#ff4f87', '#7955e8', '#45d4ca', '#f4c74f', '#3855be', '#16a06c']

function avatarColor(id: number): string {
  return AVATAR_COLORS[id % AVATAR_COLORS.length]
}

const TAG_CLASS: Record<string, string> = { pink: '', violet: 'blue', aqua: 'green', lime: 'green', gold: 'gold' }

type Filter = 'all' | 'hobby' | 'csr' | 'other' | 'mine'
type Sort = 'az' | 'popular'

export function HobbyClubs({ employee }: { employee: Employee }) {
  const [communities, setCommunities] = useState<Community[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [justJoinedId, setJustJoinedId] = useState<number | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('popular')
  const [query, setQuery] = useState('')

  const load = async () => {
    try {
      const data = await api.get<{ communities: Community[] }>(`/communities?employee_id=${employee.id}`)
      setCommunities(data.communities)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    load()
  }, [employee.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const join = async (communityId: number) => {
    setBusyId(communityId)
    try {
      await api.post(`/communities/${communityId}/join`, { employee_id: employee.id })
      await load()
      setJustJoinedId(communityId)
      setTimeout(() => setJustJoinedId((id) => (id === communityId ? null : id)), 1400)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusyId(null)
    }
  }

  const leave = async (communityId: number) => {
    setBusyId(communityId)
    try {
      await api.post(`/communities/${communityId}/leave`, { employee_id: employee.id })
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusyId(null)
    }
  }

  const hobbyCount = communities?.filter((c) => c.category === 'Hobby Clubs').length ?? 0
  const csrCount = communities?.filter((c) => c.category === 'CSR Activity').length ?? 0
  const myClubs = useMemo(() => communities?.filter((c) => c.is_member) ?? [], [communities])
  const joinedCount = myClubs.length

  const filtered = useMemo(() => {
    if (!communities) return []
    let list = communities
    if (filter === 'hobby') list = list.filter((c) => c.category === 'Hobby Clubs')
    else if (filter === 'csr') list = list.filter((c) => c.category === 'CSR Activity')
    else if (filter === 'other') list = list.filter((c) => c.category !== 'Hobby Clubs' && c.category !== 'CSR Activity')
    else if (filter === 'mine') list = list.filter((c) => c.is_member)
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      list = list.filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
    }
    list = [...list].sort((a, b) =>
      sort === 'popular' ? b.member_count - a.member_count : a.name.localeCompare(b.name)
    )
    return list
  }, [communities, filter, query, sort])

  return (
    <div>
      <div className="banner">
        <span className="eyebrow" style={{ color: '#f4c74f' }}>Find your people</span>
        <h1 style={{ margin: '6px 0 0', color: '#fff' }}>🎉 Hobby Clubs</h1>
        <p>Join colleagues who share what you love outside of work — no agenda, just good company.</p>
        <div className="banner-stats">
          <div className="bstat">
            <span className="n">{communities?.length ?? '—'}</span>
            <span className="l">Clubs open</span>
          </div>
          <div className="bstat">
            <span className="n">{hobbyCount}</span>
            <span className="l">Hobby clubs</span>
          </div>
          <div className="bstat">
            <span className="n">{joinedCount}</span>
            <span className="l">You've joined</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <p>Something went wrong: {error}</p>
          <button className="btn btn-secondary" onClick={load} style={{ marginTop: 10 }}>
            Try again
          </button>
        </div>
      )}

      <div className="card my-clubs-card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 style={{ margin: 0 }}>🏆 My Clubs</h2>
          <span className="muted" style={{ fontSize: 12 }}>{joinedCount} joined</span>
        </div>
        {myClubs.length === 0 ? (
          <p className="muted" style={{ marginTop: 8 }}>
            You haven't joined any clubs yet — hit "Join club" on one below and it'll show up here.
          </p>
        ) : (
          <div className="my-clubs-row">
            {myClubs.map((c) => (
              <div key={c.id} className="my-club-chip">
                <span className="my-club-chip-icon">{CLUB_ICON[c.name] ?? CATEGORY_ICON[c.category] ?? '✨'}</span>
                <span>{c.name}</span>
                <button
                  className="my-club-chip-leave"
                  title="Leave club"
                  aria-label={`Leave ${c.name}`}
                  disabled={busyId === c.id}
                  onClick={() => leave(c.id)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="club-search-row">
        <div className="club-search">
          <span className="icon">🔎</span>
          <input placeholder="Search clubs by name or topic…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="club-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="popular">Sort: Most popular</option>
          <option value="az">Sort: A–Z</option>
        </select>
      </div>

      <div className="chip-row">
        <button className={`chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          All clubs <span className="count">{communities?.length ?? 0}</span>
        </button>
        <button className={`chip ${filter === 'hobby' ? 'active' : ''}`} onClick={() => setFilter('hobby')}>
          🎲 Hobby clubs <span className="count">{hobbyCount}</span>
        </button>
        <button className={`chip ${filter === 'csr' ? 'active' : ''}`} onClick={() => setFilter('csr')}>
          🌍 CSR Activity <span className="count">{csrCount}</span>
        </button>
        <button className={`chip ${filter === 'other' ? 'active' : ''}`} onClick={() => setFilter('other')}>
          🤝 Work circles <span className="count">{(communities?.length ?? 0) - hobbyCount - csrCount}</span>
        </button>
        <button className={`chip ${filter === 'mine' ? 'active' : ''}`} onClick={() => setFilter('mine')}>
          ✅ My clubs <span className="count">{joinedCount}</span>
        </button>
      </div>

      {communities === null && !error && <p className="muted">Loading clubs…</p>}

      {communities !== null && filtered.length === 0 && (
        <div className="card">
          <p className="muted">No clubs match that search — try a different word or filter.</p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="grid grid-3">
          {filtered.map((c, i) => {
            const accent = ACCENTS[i % ACCENTS.length]
            const isHobby = c.category === 'Hobby Clubs'
            const icon = CLUB_ICON[c.name] ?? CATEGORY_ICON[c.category] ?? '✨'
            const justJoined = justJoinedId === c.id
            return (
              <div key={c.id} className={`card club-card ${c.is_member ? 'joined' : ''}`}>
                <span className="club-top-bar" style={{ background: accent.top }} />
                <div className="club-icon" style={{ background: accent.icon }}>
                  {icon}
                </div>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`tag ${TAG_CLASS[accent.tag]}`}>{isHobby ? '🎲 Hobby Club' : c.category}</span>
                  {c.member_count >= 3 && <span className="tag gold" style={{ fontSize: 10.5 }}>🔥 Trending</span>}
                </div>
                <h3 style={{ margin: '10px 0 2px' }}>{c.name}</h3>
                <p className="club-desc">{c.description}</p>

                <div className="club-footer">
                  <div className="avatar-stack">
                    {(c.members_preview ?? []).slice(0, 3).map((m) => (
                      <div key={m.id} className="mini-avatar" style={{ background: avatarColor(m.id) }} title={m.name}>
                        {m.avatar_initials}
                      </div>
                    ))}
                    {c.member_count > 3 && <div className="mini-more">+{c.member_count - 3}</div>}
                    {c.member_count === 0 && <span className="muted" style={{ fontSize: 11 }}>Be the first to join</span>}
                  </div>
                  {c.is_member ? (
                    <button
                      className="btn btn-club-leave"
                      disabled={busyId === c.id}
                      onClick={() => leave(c.id)}
                    >
                      {busyId === c.id ? 'Leaving…' : '✓ Joined · Leave'}
                    </button>
                  ) : (
                    <button
                      className="btn btn-primary"
                      disabled={busyId === c.id}
                      onClick={() => join(c.id)}
                      style={justJoined ? { animation: 'c360-pop .4s ease' } : undefined}
                    >
                      {busyId === c.id ? 'Joining…' : 'Join club'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
