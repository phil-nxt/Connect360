import { useEffect, useRef, useState } from 'react'
import { NAV_PAGES, type PageKey } from '../nav'
import { useEmployee } from '../context/EmployeeContext'
import type { Employee } from '../types'

export function Topbar({
  page,
  employee,
  onCheckin,
  onNavigate,
}: {
  page: PageKey
  employee: Employee
  onCheckin: () => void
  onNavigate: (p: PageKey) => void
}) {
  const { logout } = useEmployee()
  const title = NAV_PAGES.find((p) => p.key === page)?.title ?? page
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [menuOpen])

  return (
    <div className="appbar">
      <div className="appbar-brand">
        <span className="appbar-logo">K</span>
        <div className="appbar-title">
          <b>KONNEKT</b>
          <small>{title}</small>
        </div>
      </div>
      <div className="row" style={{ alignItems: 'center' }}>
        <button className="btn btn-secondary" onClick={onCheckin}>
          Log hours · Weekly check-in
        </button>
        <div ref={menuRef} style={{ position: 'relative' }}>
          <div
            className="avatar"
            style={{ cursor: 'pointer' }}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {employee.avatar_initials}
          </div>
          {menuOpen && (
            <div className="appbar-menu">
              <div className="appbar-menu-header">
                <div style={{ fontWeight: 700 }}>{employee.name}</div>
                <div className="muted" style={{ fontSize: 12.5, wordBreak: 'break-all' }}>
                  {employee.email}
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>
                  {employee.user_role} · {employee.department} · {employee.location}
                </div>
              </div>
              <button
                className="btn btn-ghost"
                style={{ width: '100%', marginTop: 8, justifyContent: 'center' }}
                onClick={() => {
                  setMenuOpen(false)
                  onNavigate('profile')
                }}
              >
                ⚙ My Profile & Privacy
              </button>
              <button
                className="btn btn-ghost"
                style={{ width: '100%', marginTop: 6, justifyContent: 'center' }}
                onClick={() => {
                  setMenuOpen(false)
                  logout()
                }}
              >
                ⇥ Log out / Switch account
              </button>
              <div className="appbar-menu-footnote">Workshop demo only — not production authentication.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
