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
    <>
      <div className="topbar">
        <div className="breadcrumb">
          Employee experience / <b>{title}</b>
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
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 8px)',
                  minWidth: 220,
                  background: '#fff',
                  border: '1px solid var(--line)',
                  borderRadius: 10,
                  boxShadow: '0 8px 24px rgba(16,29,53,.12)',
                  padding: 10,
                  zIndex: 20,
                }}
              >
                <div style={{ padding: '4px 8px 10px', borderBottom: '1px solid var(--line)' }}>
                  <div style={{ fontWeight: 700 }}>{employee.name}</div>
                  <div className="muted" style={{ fontSize: 12.5, wordBreak: 'break-all' }}>
                    {employee.email}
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
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <hr className="divider" />
    </>
  )
}
