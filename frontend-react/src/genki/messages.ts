import type { GenkiState } from './GenkiContext'

/** `/genki.svg` alone 404s behind this app's `/app/5173/` base path (see vite.config.ts) —
 *  every <img> must resolve it through BASE_URL like api.ts does for fetches. */
export const GENKI_SVG = `${import.meta.env.BASE_URL}genki.svg`

/** Tiny emoji badge layered on the dock/toast/modal per state — cheap way to vary
 *  expression without new art, since the SVG itself only has one pose. */
export const GENKI_STATE_EMOJI: Record<GenkiState, string | null> = {
  idle: null,
  happy: '😊',
  excited: '✨',
  proud: '🏆',
  curious: '🤔',
  sad: '😢',
  thinking: '💭',
  sleeping: '💤',
  motivating: '💪',
  celebrating: '🎉',
  encouraging: '🙌',
  walking: null,
}

export interface GenkiMessage {
  state: GenkiState
  text: string
  surface: 'toast' | 'modal' | 'dock'
}

/** Copy table keyed by event name — add a new reaction by adding one entry here
 *  and one `react(GENKI_MESSAGES.xyz(...))` call site, never a new component. */
export const GENKI_MESSAGES = {
  firstLogin: (name: string): GenkiMessage => ({
    state: 'curious',
    surface: 'dock',
    text: `Hi, I'm Genki! Let's get your profile set up, ${name} — 2 minutes, I promise.`,
  }),
  onboardingStep: (title: string): GenkiMessage => ({
    state: 'curious',
    surface: 'dock',
    text: title,
  }),
  streakContinues: (streak: number): GenkiMessage => ({
    state: 'excited',
    surface: 'toast',
    text: `🔥 ${streak}-day streak! You're on fire.`,
  }),
  streakAtRisk: (): GenkiMessage => ({
    state: 'motivating',
    surface: 'dock',
    text: "Don't lose your streak — 2 minutes is all it takes.",
  }),
  returningShort: (): GenkiMessage => ({
    state: 'happy',
    surface: 'toast',
    text: 'Good to see you again! Pick up where you left off?',
  }),
  returningLong: (): GenkiMessage => ({
    state: 'encouraging',
    surface: 'toast',
    text: "It's been a while — a few new matches are waiting for you.",
  }),
  stampEarned: (name: string): GenkiMessage => ({
    state: 'celebrating',
    surface: 'modal',
    text: `🏆 New stamp: ${name}! Nicely done.`,
  }),
  levelUp: (tier: string): GenkiMessage => ({
    state: 'proud',
    surface: 'modal',
    text: `Level up — welcome to ${tier}!`,
  }),
  gameStarted: (): GenkiMessage => ({
    state: 'thinking',
    surface: 'dock',
    text: 'Take your time, no pressure.',
  }),
  gameCorrect: (points: number): GenkiMessage => ({
    state: 'celebrating',
    surface: 'toast',
    text: `Nailed it! +${points} XP.`,
  }),
  gameIncorrect: (): GenkiMessage => ({
    state: 'encouraging',
    surface: 'toast',
    text: 'So close — want to try the next one?',
  }),
  missionComplete: (): GenkiMessage => ({
    state: 'proud',
    surface: 'toast',
    text: "Mission complete — that's real impact.",
  }),
  profileComplete: (): GenkiMessage => ({
    state: 'happy',
    surface: 'dock',
    text: "Your profile's looking great.",
  }),
  learningProgress: (streak: number): GenkiMessage => ({
    state: 'motivating',
    surface: 'dock',
    text: `${streak} days of curiosity. Keep going!`,
  }),
  actionFailed: (): GenkiMessage => ({
    state: 'sad',
    surface: 'toast',
    text: "Hmm, that didn't go through — want to try again?",
  }),
  newFeature: (name: string): GenkiMessage => ({
    state: 'excited',
    surface: 'toast',
    text: `New: ${name}! Want a quick look?`,
  }),
  sleeping: (): GenkiMessage => ({
    state: 'sleeping',
    surface: 'dock',
    text: 'Zzz…',
  }),
} as const
