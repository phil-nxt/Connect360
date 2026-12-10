import { NAV_PAGES, type PageKey } from '../nav'
import { useEmployee } from '../context/EmployeeContext'
import { hasPlayedToday } from '../dailyBoost'

export function Sidebar({ page, onNavigate }: { page: PageKey; onNavigate: (p: PageKey) => void }) {
  const { employee, logout } = useEmployee()
  const showPlayBadge = employee ? !hasPlayedToday(employee.id) : false

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brandmark">D</div>
        <div>
          <b>Connect360</b>
          <small>BY DENTSU</small>
        </div>
      </div>
      {NAV_PAGES.filter((p) => p.key !== 'knowledge' && p.key !== 'profile').map((p) => (
        <button
          key={p.key}
          className={`nav-btn ${p.key === page ? 'active' : ''}`}
          onClick={() => onNavigate(p.key)}
        >
          <span>{p.icon}</span>
          <span>{p.title}</span>
          {p.key === 'play' && showPlayBadge && <span className="nav-dot" aria-label="Daily brain boost waiting" />}
        </button>
      ))}
      <div className="footnote">
        <b>Designed for equal access</b>
        Remote and office colleagues receive the same recommendations, contribution rules and
        recognition opportunities.
      </div>
      <details className="role-switcher">
        <summary>🔧 Signed in as {employee?.name}</summary>
        <p className="meta" style={{ marginTop: 6 }}>Workshop demo only — not production authentication.</p>
        {employee && (
          <div className="meta">
            Role: {employee.user_role} · Dept: {employee.department} · Location: {employee.location}
          </div>
        )}
        <button className="btn btn-ghost" style={{ marginTop: 10, width: '100%' }} onClick={logout}>
          Switch account
        </button>
      </details>
    </aside>
  )
}
