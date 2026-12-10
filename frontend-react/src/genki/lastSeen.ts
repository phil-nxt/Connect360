const LAST_SEEN_PREFIX = 'c360-genki-last-seen-'
const DAY_MS = 86_400_000

export type ReturnKind = 'none' | 'short' | 'long'

/** Classifies how long an employee has been away, then stamps "now" as the new last-seen time.
 *  Call once per Shell mount — purely client-side, same pattern as dailyBoost.ts. */
export function checkReturnAndStamp(employeeId: number): ReturnKind {
  const key = `${LAST_SEEN_PREFIX}${employeeId}`
  const last = localStorage.getItem(key)
  localStorage.setItem(key, String(Date.now()))
  if (!last) return 'none'

  const away = Date.now() - Number(last)
  if (away > 7 * DAY_MS) return 'long'
  if (away > DAY_MS) return 'short'
  return 'none'
}
