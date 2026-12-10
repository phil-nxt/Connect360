export const NAV_PAGES = [
  { key: 'home', icon: '⌂', title: 'Home' },
  { key: 'people', icon: '◎', title: 'Swipe to Connect' },
  { key: 'requests', icon: '📨', title: 'Requests Inbox' },
  { key: 'opportunities', icon: '✦', title: 'Opportunity Radar & Career Growth' },
  { key: 'missions', icon: '◈', title: 'Shared Missions' },
  { key: 'clubs', icon: '🎲', title: 'Hobby Clubs' },
  { key: 'passport', icon: '✧', title: 'Stamp Passport' },
  { key: 'play', icon: '🧠', title: 'Play & Learn' },
  { key: 'growth', icon: '🌱', title: 'Growth & Manager Connect' },
  { key: 'knowledge', icon: '❔', title: 'Ask DGS' },
  { key: 'insights', icon: '▥', title: 'Engagement Insights' },
  { key: 'profile', icon: '⚙', title: 'My Profile & Privacy' },
] as const

export type PageKey = (typeof NAV_PAGES)[number]['key']

// Top-level app sections — each groups a few related pages behind one icon-rail entry so the
// rail stays short, like a desktop app's activity bar rather than a long dashboard menu.
export const NAV_GROUPS = [
  { key: 'home', icon: '⌂', label: 'Home', pages: ['home'] },
  { key: 'connect', icon: '◎', label: 'Connect', pages: ['people', 'requests'] },
  { key: 'community', icon: '🎉', label: 'Community', pages: ['clubs', 'missions'] },
  { key: 'grow', icon: '🌱', label: 'Grow', pages: ['opportunities', 'growth'] },
  { key: 'rewards', icon: '🏆', label: 'Rewards', pages: ['passport', 'play'] },
  { key: 'insights', icon: '▥', label: 'Insights', pages: ['insights'] },
] as const satisfies readonly { key: string; icon: string; label: string; pages: readonly PageKey[] }[]

export type GroupKey = (typeof NAV_GROUPS)[number]['key']

export function groupForPage(page: PageKey): (typeof NAV_GROUPS)[number] | undefined {
  return NAV_GROUPS.find((g) => (g.pages as readonly PageKey[]).includes(page))
}
