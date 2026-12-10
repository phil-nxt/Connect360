import { NAV_PAGES, type PageKey } from '../nav'
import { useEmployee } from '../context/EmployeeContext'

export function Sidebar({ page, onNavigate }: { page: PageKey; onNavigate: (p: PageKey) => void }) {
  const { employees, employee, setEmployeeId } = useEmployee()

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brandmark">D</div>
        <div>
          <b>Connect360</b>
          <small>BY DENTSU</small>
        </div>
      </div>
      {NAV_PAGES.map((p) => (
        <button
          key={p.key}
          className={`nav-btn ${p.key === page ? 'active' : ''}`}
          onClick={() => onNavigate(p.key)}
        >
          <span>{p.icon}</span>
          <span>{p.title}</span>
        </button>
      ))}
      <div className="footnote">
        <b>Designed for equal access</b>
        Remote and office colleagues receive the same recommendations, contribution rules and
        recognition opportunities.
      </div>
      <details className="role-switcher">
        <summary>🔧 Demo user / role switcher</summary>
        <p className="meta" style={{ marginTop: 6 }}>Workshop demo only — not production authentication.</p>
        <select
          value={employee?.id ?? ''}
          onChange={(e) => setEmployeeId(Number(e.target.value))}
        >
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        {employee && (
          <div className="meta">
            Role: {employee.user_role} · Dept: {employee.department} · Location: {employee.location}
          </div>
        )}
      </details>
    </aside>
  )
}
