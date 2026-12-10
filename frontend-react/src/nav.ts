export const NAV_PAGES = [
  { key: 'home', icon: '⌂', title: 'Home' },
  { key: 'people', icon: '◎', title: 'Swipe to Connect' },
  { key: 'requests', icon: '📨', title: 'Requests Inbox' },
  { key: 'opportunities', icon: '✦', title: 'Opportunity Radar' },
  { key: 'missions', icon: '◈', title: 'Shared Missions' },
  { key: 'clubs', icon: '🎲', title: 'Hobby Clubs' },
  { key: 'passport', icon: '✧', title: 'Stamp Passport' },
  { key: 'play', icon: '🧠', title: 'Play & Learn' },
  { key: 'growth', icon: '🌱', title: 'Growth & Manager Connect' },
  { key: 'career', icon: '🚀', title: 'Career Paths' },
  { key: 'knowledge', icon: '❔', title: 'Ask DGS' },
  { key: 'insights', icon: '▥', title: 'Engagement Insights' },
  { key: 'profile', icon: '⚙', title: 'My Profile & Privacy' },
] as const

export type PageKey = (typeof NAV_PAGES)[number]['key']
