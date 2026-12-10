const SEEN_PREFIX = 'c360-daily-boost-seen-'
const PLAYED_PREFIX = 'c360-daily-boost-played-'
const STREAK_PREFIX = 'c360-daily-boost-streak-'
const STREAK_DATE_PREFIX = 'c360-daily-boost-streak-date-'

function today() {
  return new Date().toISOString().slice(0, 10)
}

function yesterday() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().slice(0, 10)
}

export function hasSeenPopupToday(employeeId: number) {
  return !!localStorage.getItem(`${SEEN_PREFIX}${employeeId}-${today()}`)
}

export function markPopupSeenToday(employeeId: number) {
  localStorage.setItem(`${SEEN_PREFIX}${employeeId}-${today()}`, '1')
}

export function hasPlayedToday(employeeId: number) {
  return localStorage.getItem(`${PLAYED_PREFIX}${employeeId}`) === today()
}

export function getStreak(employeeId: number) {
  return Number(localStorage.getItem(`${STREAK_PREFIX}${employeeId}`) ?? '0')
}

export function markPlayedToday(employeeId: number) {
  if (hasPlayedToday(employeeId)) return getStreak(employeeId)
  const lastPlayed = localStorage.getItem(`${STREAK_DATE_PREFIX}${employeeId}`)
  const streak = lastPlayed === yesterday() ? getStreak(employeeId) + 1 : 1
  localStorage.setItem(`${PLAYED_PREFIX}${employeeId}`, today())
  localStorage.setItem(`${STREAK_DATE_PREFIX}${employeeId}`, today())
  localStorage.setItem(`${STREAK_PREFIX}${employeeId}`, String(streak))
  return streak
}

/** Deterministic "mini-game of the day" index into a list of a given length. */
export function dailyIndex(length: number) {
  if (length <= 0) return 0
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000,
  )
  return dayOfYear % length
}
