import type { DirectoryEntry } from '../types'

export function AccountCard({ account, onSelect }: { account: DirectoryEntry; onSelect: (id: number) => void }) {
  const isMentor = Boolean(account.mentoring?.is_mentor)
  const isMentee = Boolean(account.mentoring?.is_mentee)
  const isAdmin = account.user_role === 'admin'
  return (
    <button className="account-card" onClick={() => onSelect(account.id)}>
      <div className="avatar" style={{ width: 44, height: 44, fontSize: 15 }}>
        {account.avatar_initials}
      </div>
      <div style={{ flex: 1, textAlign: 'left' }}>
        <div style={{ fontWeight: 700 }}>{account.name}</div>
        <div className="muted" style={{ fontSize: 12 }}>
          {account.role_title} · {account.department}
        </div>
        <div style={{ marginTop: 6 }}>
          {isAdmin && <span className="tag orange">HRBP / Admin</span>}
          {isMentor && <span className="tag green">Mentor</span>}
          {isMentee && <span className="tag blue">Mentee</span>}
          {!isAdmin && !isMentor && !isMentee && <span className="tag">Peer</span>}
        </div>
        <div style={{ marginTop: 6 }}>
          {account.interests.slice(0, 3).map((i) => (
            <span className="skill" key={i}>{i}</span>
          ))}
        </div>
      </div>
    </button>
  )
}
