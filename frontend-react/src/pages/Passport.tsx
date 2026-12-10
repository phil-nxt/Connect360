import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { Employee, Passport as PassportType } from '../types'
import { levelInfo, XpBar } from '../components/Widgets'
import { useGenki } from '../genki/GenkiContext'
import { GENKI_MESSAGES } from '../genki/messages'

export function Passport({ employee }: { employee: Employee }) {
  const [passport, setPassport] = useState<PassportType | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [newStamps, setNewStamps] = useState<string[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const { react } = useGenki()
  const lastTier = useRef<string | null>(null)

  const load = () => {
    setError(null)
    api
      .get<PassportType>(`/employees/${employee.id}/passport`)
      .then(setPassport)
      .catch((e: Error) => setError(e.message))
  }

  useEffect(load, [employee.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!passport) return
    const tier = levelInfo(passport.xp).name
    if (lastTier.current && lastTier.current !== tier) {
      react(GENKI_MESSAGES.levelUp(tier))
    }
    lastTier.current = tier
  }, [passport]) // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = async () => {
    setRefreshing(true)
    setNewStamps([])
    try {
      const result = await api.post<{ newly_earned_stamps: string[] }>(
        `/employees/${employee.id}/achievements/refresh`,
      )
      setNewStamps(result.newly_earned_stamps)
      if (result.newly_earned_stamps.length > 0) {
        react(GENKI_MESSAGES.stampEarned(result.newly_earned_stamps[0]))
      }
      load()
    } catch (e) {
      setError((e as Error).message)
      react(GENKI_MESSAGES.actionFailed())
    } finally {
      setRefreshing(false)
    }
  }

  if (error) {
    return (
      <div>
        <h1>Stamp Passport</h1>
        <div className="card">
          <p>Couldn't load your passport: {error}</p>
          <button className="btn btn-secondary" onClick={load} style={{ marginTop: 10 }}>
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (!passport) return <p className="muted">Loading passport…</p>
  const level = levelInfo(passport.xp)

  return (
    <div>
      <h1>Stamp Passport</h1>
      <p className="muted">Every stamp and XP amount is computed by deterministic rules — never by the AI.</p>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{level.icon} {level.name}</div>
            <div className="muted">{level.sub}</div>
          </div>
          <button className="btn btn-secondary" onClick={refresh} disabled={refreshing}>
            {refreshing ? 'Checking…' : 'Refresh eligibility'}
          </button>
        </div>
        <div style={{ marginTop: 12 }}>
          <XpBar xp={passport.xp} target={level.target} label={`${passport.xp} XP`} />
        </div>
        {newStamps.length > 0 && (
          <div className="callout" style={{ marginTop: 12 }}>
            🎉 New stamp{newStamps.length > 1 ? 's' : ''} earned: {newStamps.join(', ')}
          </div>
        )}
        {newStamps.length === 0 && !refreshing && (
          <div className="muted" style={{ marginTop: 10, fontSize: 11.5 }}>
            Last check found no newly-eligible stamps.
          </div>
        )}
      </div>

      <div className="card">
        <h2>Earned stamps ({passport.earned.length})</h2>
        {passport.earned.length === 0 ? (
          <p className="muted">No stamps yet — connect, mentor, and contribute to start earning them.</p>
        ) : (
          <div className="stamp-grid">
            {passport.earned.map((a) => (
              <div key={a.code} className="stamp earned">
                <span className="icon">{a.icon}</span>
                <div className="name">{a.name}</div>
                <div className="desc">{a.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Locked stamps ({passport.locked.length})</h2>
        <div className="stamp-grid">
          {passport.locked.map((a) => (
            <div key={a.code} className="stamp">
              <span className="icon">{a.icon}</span>
              <div className="name">{a.name}</div>
              <div className="desc">{a.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
