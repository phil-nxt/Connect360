import { NAV_PAGES, type PageKey } from '../nav'
import type { Employee } from '../types'

export function Topbar({
  page,
  employee,
  onCheckin,
}: {
  page: PageKey
  employee: Employee
  onCheckin: () => void
}) {
  const title = NAV_PAGES.find((p) => p.key === page)?.title ?? page
  return (
    <>
      <div className="topbar">
        <div className="breadcrumb">
          Employee experience / <b>{title}</b>
        </div>
        <div className="row" style={{ alignItems: 'center' }}>
          <button className="btn btn-secondary" onClick={onCheckin}>
            Log hours · Weekly check-in
          </button>
          <div className="avatar">{employee.avatar_initials}</div>
        </div>
      </div>
      <hr className="divider" />
    </>
  )
}
