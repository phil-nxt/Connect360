import { useEmployee } from '../context/EmployeeContext'

export function Login() {
  const { employees, login, loading } = useEmployee()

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
        <h1 style={{ marginBottom: 4 }}>Pick your account</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          No password needed — just tap your name to jump in and see your own Connect360 profile and matches.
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
