export function MatchRing({ percent, size = 54 }: { percent: number; size?: number }) {
  const color = percent >= 75 ? '#147a56' : percent >= 50 ? '#a76012' : '#3855c5'
  const track = percent >= 75 ? '#e5f7ef' : percent >= 50 ? '#fff2e3' : '#eaf0ff'
  return (
    <div
      className="matchring"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${color} calc(${percent}*1%), ${track} 0)`,
      }}
    >
      <span style={{ color, fontSize: Math.round(size * 0.24) }}>{percent}%</span>
    </div>
  )
}

export function XpBar({ xp, target, label }: { xp: number; target: number; label?: string }) {
  const pct = target ? Math.min(100, Math.round((xp / target) * 100)) : 100
  return (
    <div>
      <div className="xpbar">
        <div className="xpbar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="xpbar-label">{label ?? `${xp} / ${target} XP`}</div>
    </div>
  )
}

const XP_TIERS: [number, string, string][] = [
  [0, 'Newcomer', '🌱'],
  [50, 'Connector', '🤝'],
  [120, 'Catalyst', '⚡'],
  [220, 'Champion', '🏆'],
  [350, 'Legend', '👑'],
]

export function levelInfo(xp: number) {
  let idx = 0
  XP_TIERS.forEach((tier, i) => {
    if (xp >= tier[0]) idx = i
  })
  const [threshold, name, icon] = XP_TIERS[idx]
  if (idx + 1 < XP_TIERS.length) {
    const [nextThreshold, nextName] = XP_TIERS[idx + 1]
    const pct = Math.round(Math.min(100, ((xp - threshold) / (nextThreshold - threshold)) * 100))
    return { name, icon, pct, sub: `${nextThreshold - xp} XP to ${nextName}`, target: nextThreshold }
  }
  return { name, icon, pct: 100, sub: 'Top tier reached', target: xp }
}

export function StatCard({ num, label, icon }: { num: string | number; label: string; icon?: string }) {
  return (
    <div className="card stat">
      {icon && <div style={{ position: 'absolute', top: 10, right: 12, fontSize: 20, opacity: 0.5 }}>{icon}</div>}
      <div className="num">{num}</div>
      <div className="label">{label}</div>
    </div>
  )
}
