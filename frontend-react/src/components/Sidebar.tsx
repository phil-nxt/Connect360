import { NAV_PAGES, NAV_GROUPS, groupForPage, type PageKey } from '../nav'
import { useEmployee } from '../context/EmployeeContext'
import { hasPlayedToday } from '../dailyBoost'

export function Sidebar({ page, onNavigate }: { page: PageKey; onNavigate: (p: PageKey) => void }) {
  const { employee } = useEmployee()
  const showPlayBadge = employee ? !hasPlayedToday(employee.id) : false
  const activeGroup = groupForPage(page)

  const pageMeta = (key: PageKey) => NAV_PAGES.find((p) => p.key === key)!
  const groupHasBadge = (groupKey: string) =>
    groupKey === 'rewards' && showPlayBadge

  return (
    <aside className="app-rail">
      <div className="rail">
        <div className="rail-logo" title="KONNEKT">
          K
        </div>
        <div className="rail-groups">
          {NAV_GROUPS.map((g) => (
            <button
              key={g.key}
              className={`rail-btn ${g.key === activeGroup?.key ? 'active' : ''}`}
              title={g.label}
              aria-label={g.label}
              onClick={() => onNavigate(g.pages[0] as PageKey)}
            >
              <span className="rail-btn-icon">{g.icon}</span>
              <span className="rail-btn-label">{g.label}</span>
              {groupHasBadge(g.key) && <span className="nav-dot rail-dot" aria-label="Something waiting" />}
            </button>
          ))}
        </div>
        <button
          className="rail-btn rail-help"
          title="Designed for equal access — remote and office colleagues receive the same recommendations, contribution rules and recognition opportunities."
          aria-label="About this app"
        >
          <span className="rail-btn-icon">ⓘ</span>
          <span className="rail-btn-label">About</span>
        </button>
      </div>

      {activeGroup && activeGroup.pages.length > 1 && (
        <div className="rail-panel">
          <div className="rail-panel-title">{activeGroup.label}</div>
          {activeGroup.pages.map((key) => {
            const p = pageMeta(key as PageKey)
            return (
              <button
                key={p.key}
                className={`nav-btn ${p.key === page ? 'active' : ''}`}
                onClick={() => onNavigate(p.key)}
              >
                <span>{p.icon}</span>
                <span>{p.title}</span>
                {p.key === 'play' && showPlayBadge && <span className="nav-dot" aria-label="Daily brain boost waiting" />}
              </button>
            )
          })}
        </div>
      )}
    </aside>
  )
}
