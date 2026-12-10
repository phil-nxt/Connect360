import { useState } from 'react'
import { useEmployee } from '../context/EmployeeContext'
import { GenkiInlineBubble } from '../genki/GenkiInlineBubble'

export function Login() {
  const { employees, login, loginWithEmail, loading } = useEmployee()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submitEmail = async () => {
    if (!email.trim()) return
    setSubmitting(true)
    setError(null)
    try {
      await loginWithEmail(email.trim())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="brand" style={{ padding: 0, marginBottom: 18 }}>
          <div className="brandmark">D</div>
          <div>
            <b style={{ color: 'var(--ink)' }}>Connect360</b>
            <small style={{ color: 'var(--muted)' }}>BY DENTSU</small>
          </div>
        </div>

        <GenkiInlineBubble />

        <h1 style={{ marginBottom: 4 }}>Sign in to Connect360</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          New here? Use your work email — if it's your first time, we'll ask a few quick questions
          to build your profile and start matching you with colleagues.
        </p>

        <div className="row" style={{ margin: '14px 0' }}>
          <input
            placeholder="you@dentsu.com or you@merkle.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submitEmail()}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" onClick={submitEmail} disabled={submitting || !email.trim()}>
            {submitting ? 'Checking…' : 'Continue'}
          </button>
        </div>
        {error && <div className="callout callout-error" role="alert">⚠ {error}</div>}

        <p className="muted" style={{ margin: '18px 0 8px', fontSize: 11.5 }}>
          — or jump in as an existing demo account —
        </p>

        {loading ? (
          <p className="muted">Loading accounts…</p>
        ) : (
          <div className="account-grid">
            {employees.map((e) => (
              <button key={e.id} className="account-card" onClick={() => login(e.id)}>
                <div className="avatar" style={{ width: 44, height: 44, fontSize: 15 }}>{e.avatar_initials}</div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontWeight: 700 }}>{e.name}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{e.role_title} · {e.department}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        <p className="muted" style={{ marginTop: 16, fontSize: 11.5 }}>
          Workshop demo only — not production authentication. Anyone can sign in as any seeded demo account.
        </p>
      </div>
    </div>
  )
}
