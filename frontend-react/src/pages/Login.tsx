import { useState } from 'react'
import { api } from '../api'
import type { FullProfile } from '../types'
import { useEmployee } from '../context/EmployeeContext'

const EMAIL_PATTERN = /^[^\s@]+@(dentsu|merkle)\.com$/i

export function Login() {
  const { login } = useEmployee()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Use your work email — it must end in @dentsu.com or @merkle.com.')
      return
    }

    setSubmitting(true)
    try {
      const employee = await api.post<FullProfile>('/auth/login', { email: email.trim() })
      login(employee.id)
    } catch {
      setError('No Connect360 account found for that email.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card" style={{ maxWidth: 420 }}>
        <div className="brand" style={{ padding: 0, marginBottom: 18 }}>
          <div className="brandmark">D</div>
          <div>
            <b style={{ color: 'var(--ink)' }}>Connect360</b>
            <small style={{ color: 'var(--muted)' }}>BY DENTSU</small>
          </div>
        </div>
        <h1 style={{ marginBottom: 4 }}>Sign in</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          Use your work email to sign in. Everyone sees their own Connect360 profile and matches;
          HRBP/Admin accounts additionally see the full team directory.
        </p>

        <form onSubmit={submit}>
          <div className="field">
            <label>Work email</label>
            <input
              type="email"
              placeholder="you@dentsu.com or you@merkle.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </div>
          {error && <div className="callout" style={{ background: '#fdeef0', color: '#a3263f', borderColor: '#f6cdd3', marginBottom: 12 }}>{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={submitting} style={{ width: '100%' }}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="muted" style={{ marginTop: 16, fontSize: 11.5 }}>
          Workshop demo only — not production authentication. No password is checked; access is
          limited to seeded @dentsu.com / @merkle.com demo accounts.
        </p>
      </div>
    </div>
  )
}
