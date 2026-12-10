import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Passport as PassportType } from '../types'
import { levelInfo, XpBar } from '../components/Widgets'

export function Passport({ employee }: { employee: Employee }) {
  const [passport, setPassport] = useState<PassportType | null>(null)

  const load = () => api.get<PassportType>(`/employees/${employee.id}/passport`).then(setPassport)
  useEffect(load, [employee.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = async () => {
    await api.post(`/employees/${employee.id}/achievements/refresh`)
    load()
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
          <button className="btn btn-secondary" onClick={refresh}>Refresh eligibility</button>
        </div>
        <div style={{ marginTop: 12 }}>
          <XpBar xp={passport.xp} target={level.target} label={`${passport.xp} XP`} />
        </div>
      </div>

      <div className="card">
        <h2>Earned stamps ({passport.earned.length})</h2>
        <div className="stamp-grid">
          {passport.earned.map((a) => (
            <div key={a.code} className="stamp earned">
              <span className="icon">{a.icon}</span>
              <div className="name">{a.name}</div>
              <div className="desc">{a.description}</div>
            </div>
          ))}
        </div>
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
