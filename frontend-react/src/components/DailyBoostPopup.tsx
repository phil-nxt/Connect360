import { useEffect, useState } from 'react'
import { getStreak, hasSeenPopupToday, markPopupSeenToday } from '../dailyBoost'

export function DailyBoostPopup({
  employeeId,
  onPlay,
}: {
  employeeId: number
  onPlay: () => void
}) {
  const [visible, setVisible] = useState(false)
  const streak = getStreak(employeeId)

  useEffect(() => {
    if (!hasSeenPopupToday(employeeId)) {
      const t = setTimeout(() => setVisible(true), 600)
      return () => clearTimeout(t)
    }
  }, [employeeId])

  const dismiss = () => {
    markPopupSeenToday(employeeId)
    setVisible(false)
  }

  const play = () => {
    dismiss()
    onPlay()
  }

  if (!visible) return null

  return (
    <div className="modal-overlay" onClick={dismiss}>
      <div className="modal boost-modal" onClick={(e) => e.stopPropagation()}>
        <span className="boost-emoji">🎮✨</span>
        <h2>Ready for your daily brain boost?</h2>
        <p className="muted">
          A 2-minute brain spark, quiz or quest to kick off your day — small win, real XP, no pressure.
        </p>
        {streak > 0 && (
          <div className="tag gold" style={{ fontSize: 13, marginTop: 4 }}>
            🔥 {streak} day streak — keep it going!
          </div>
        )}
        <div className="row" style={{ justifyContent: 'center', gap: 10, marginTop: 16 }}>
          <button className="btn btn-primary boost-cta" onClick={play}>
            🚀 Play with me
          </button>
          <button className="btn btn-secondary" onClick={dismiss}>
            Maybe later
          </button>
        </div>
      </div>
    </div>
  )
}
