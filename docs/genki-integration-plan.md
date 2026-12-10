# Genki Integration Plan — Connect360

Written for: frontend engineers implementing the Genki companion in `Connect360/frontend-react`.

Genki (`/home/participant/build-with-skills/genki.svg`) is a round red bird mascot. This plan integrates
it into the existing Connect360 React/Vite SPA (no Redux, no animation library — plain CSS keyframes,
`localStorage` for client state, `/employees/{id}/passport` for XP/stamps). All recommendations are
grounded in the current code; file/line refs are to `Connect360/frontend-react/src/...` unless noted.

## 0. Constraints this plan respects

- **No new dependency.** `package.json` has only `react`/`react-dom` — no Framer Motion, Lottie, GSAP.
  Genki is pure SVG + CSS, matching the existing `c360-fadein` / `c360-pulse` / `c360-bounce` / `c360-pop`
  keyframe vocabulary already in `styles.css`.
- **Both bottom corners are taken.** `.chat-fab` sits at `bottom:24px; right:24px` and `.askdgs-fab` at
  `bottom:24px; left:24px` (`styles.css:773-809`), both `z-index:10001`, with panels that expand upward
  from `bottom:92px`. Genki must **not** add a third bottom-corner FAB — it would collide on mobile and
  compete with two assistants already in that role. Genki is a *companion*, not a third chatbot.
- **Don't duplicate `DailyBoostPopup`/`CheckinDialog`.** Those own the daily-nudge and weekly-intention
  modals already. Genki narrates and reacts to those moments, it doesn't replace them.

## 1. Placement decision

Two surfaces, not one:

1. **Docked companion — lives in the `Sidebar`.** A persistent, small (56–64px) Genki avatar anchored
   under the nav list, above the existing `.footnote` in `Sidebar.tsx` (insert after the `.map` block
   ending at `Sidebar.tsx:28`, before the `<div className="footnote">` at line 29). It's always on
   screen on desktop, collapses to a small tappable icon in the horizontal mobile sidebar
   (`@media (max-width:780px)`, `styles.css:133-146` already hides `.footnote`/`.role-switcher` there —
   add `.genki-dock` to the same hide-list and give it a tiny fixed badge instead, see §6).
2. **Transient reaction toast — top-right, below `Topbar`.** For event-driven reactions (badge earned,
   streak milestone, level up, inactivity nudge) Genki pops a speech-bubble toast anchored
   `top: 84px; right: 24px` (below the topbar/divider, same right margin as the chat FAB column so it
   reads as "part of that side" without overlapping it). Auto-dismisses after 5–6s, dismissible on click,
   never blocks input. This is new real estate — nothing currently occupies top-right.
3. **Celebration modal — only for genuinely big moments** (level up, 7-day+ streak, milestone). Reuses
   the existing `.modal-overlay` / `.modal` pattern (`styles.css:469`, used by `CheckinDialog` and
   `DailyBoostPopup`) with Genki's SVG and `c360-pop` entrance, so it looks native, not bolted on.

`Login.tsx` and `Onboarding.tsx` render outside `<Sidebar>`/`<Topbar>` entirely (`App.tsx:36-42` returns
early before the shell). Mount a standalone, smaller Genki greeting (just the SVG + one line of dialogue,
no dock chrome) inside `.login-card`/`.login-screen` for first-login warmth — see §3.

## 2. Page-by-page

| Page (`pages/*.tsx`) | Purpose | Existing progress UI | Genki placement |
|---|---|---|---|
| `Login.tsx` | Entry / identify employee | none | Standalone greeting next to `.brand`, waving, "Hey! I'm Genki 👋" |
| `Onboarding.tsx` | Build profile, 10-step wizard (`questions` array, line 52) | `.progress-track`/`.progress-fill` (line 196) | Curious/encouraging one-liner per step, next to the progress bar — reacts to `step`/`total` |
| `Home.tsx` | Feed + profile hero + XP/connections/stamps stats (`StatCard`s, line 283-287) | `XpBar`, `levelInfo`, stat cards | Dock in sidebar reacts to passport load; toast on new opportunity or stamp |
| `People.tsx` (swipe) | Discover/connect with colleagues | match % ring | Toast on mutual match / first connection sent |
| `Requests.tsx` | Inbox for connection/mentoring requests | status tags | Toast when a request is accepted |
| `Missions.tsx` | Shared missions, contributions, progress | `MissionProgress.progress` | Toast on mission contribution accepted; proud state on completion |
| `HobbyClubs.tsx` | Communities | member counts | Curious state suggesting a club matching interests |
| `Passport.tsx` | XP, earned/locked stamps (`Achievement[]`) | `levelInfo`, `XpBar`, `.stamp-grid` | Celebration modal on `newly_earned_stamps.length > 0` (line 73-77 already detects this) |
| `PlayLearn.tsx` | Daily quiz + mini-games, streak via `dailyBoost.ts` | streak state (line 30), `AttemptResult` | Motivating state before answering, celebrating on `is_correct` + `points_awarded>0` |
| `Growth.tsx` | Mentoring / manager connect | n/a seen | Encouraging state nudging toward a mentor match |
| `Knowledge.tsx` / `AskDgsWidget.tsx` | Policy Q&A | n/a | Genki stays quiet here — this surface already has its own assistant persona; don't double up |
| `Insights.tsx` | Org-wide + personal metrics (`PersonalInsights`) | department averages | Proud state if `mine.xp` / `connections` beat `department_average` |
| `Profile.tsx` | Edit profile/privacy | n/a | Encouraging nudge if profile fields are sparse (reuse onboarding completeness signal) |

Genki should **not** appear inside `ChatWidget.tsx` or `AskDgsWidget.tsx` panels — those are
first-person assistant UIs with their own header ("Connect360 Assistant", "Ask DGS"); overlaying a second
character there would confuse whose "voice" is answering.

## 3. Genki behaviors — event catalog

| Event | Trigger (concrete, in this codebase) | State | Surface | Example line |
|---|---|---|---|---|
| First login | `employee.onboarding_completed === 0` (Onboarding.tsx render path) | Curious | Standalone greeting | "Hi, I'm Genki! Let's get your profile set up — 2 minutes, I promise." |
| Daily streak continues | `dailyBoost.getStreak(id) > 0` after `markPlayedToday` (PlayLearn.tsx:63) | Excited | Toast | "🔥 {streak}-day streak! You're on fire." |
| Inactivity (session) | No pointer/key event for 90s on page (new `useIdle` hook, §5) | Sleeping | Dock only | Eyes closed, "Zzz…" bubble; one quiet nudge only once per idle session |
| Returning after 1–2 days | `Date.now() - lastSeen > 1d && <= 2d` (new `genki-last-seen` localStorage key) | Happy | Toast on mount | "Good to see you again! Pick up where you left off?" |
| Returning after 7+ days | same check, `> 7d` | Encouraging | Toast | "It's been a while — a few new matches are waiting for you." |
| Badge/stamp earned | `Passport.refresh()` returns `newly_earned_stamps.length > 0` (Passport.tsx:29) | Celebrating | Modal | "🏆 New stamp: {name}! Nicely done." |
| Milestone / level up | `levelInfo(xp).name` changes vs. previous render (compare via ref) | Proud | Modal | "Level up — welcome to {tier}!" |
| Game started | `PlayLearn` quiz question renders, no `result` yet | Thinking | Dock | "Take your time, no pressure." |
| Game completed | `result.is_correct` true after `answer()` (PlayLearn.tsx:52-64) | Celebrating/Encouraging | Toast | Correct: "Nailed it! +{points} XP." Incorrect: "So close — want to try the next one?" |
| Goal / mission completed | `MissionProgress.progress === 100` | Proud | Toast | "Mission complete — that's real impact." |
| Profile completion | all `FullProfile` arrays non-empty | Happy | Dock | "Your profile's looking great." |
| Learning progress update | quiz streak increments (`PlayLearn.tsx` `streak` state) | Motivating | Dock | "{streak} days of curiosity. Keep going!" |
| Error / failed action | any `catch` branch already present (`Home.tsx:118`, `Onboarding.tsx:160`, etc.) | Thinking (apologetic) | Toast | "Hmm, that didn't go through — want to try again?" |
| Empty state | `media.length === 0` (Home.tsx:198), `opportunities.length === 0` (line 291), `passport.earned.length === 0` | Curious | Inline (not toast) | small Genki illustration next to existing empty-state copy, not a popup |
| New feature announcement | one-time `localStorage` flag per feature key | Excited | Toast, dismiss-and-remember | "New: Hobby Clubs! Want a quick look?" |

## 4. Emotional state machine

```
            ┌────────┐
   mount ──▶│  Idle   │◀────────────────────────┐
            └───┬────┘                          │
     90s no input│                              │ any interaction
            ┌────▼────┐   streak/badge/levelup  │
            │ Sleeping│   ┌──────────┐          │
            └────┬────┘   │Celebrating│──(3-4s)─┘
     interaction │        └────▲─────┘
            ┌────▼────┐        │ event resolved success
            │  Happy  │────────┘
            └────┬────┘
    on game start│                 on good news/match
            ┌────▼────┐   ┌─────────┐     ┌────────┐
            │ Curious │──▶│ Thinking│────▶│  Proud │
            └─────────┘   └─────────┘     └────────┘
                                 │ waiting on user action
                           ┌─────▼──────┐
                           │ Motivating │ (streak reminders, nudges)
                           └─────┬──────┘
                                 │ user inactive 1-7+ days, returns
                           ┌─────▼──────┐
                           │Encouraging │
                           └────────────┘
```

| State | Trigger | Animation | Duration | Example message |
|---|---|---|---|---|
| Idle | default, no event pending | Built-in SVG `.bob` breathe (3.2s loop) + `.eye` blink (already in `genki.svg`) | Continuous | — (silent) |
| Happy | profile complete, returning 1-2 days, like received | `c360-bounce` once (0.4s) then idle | 0.4s + settle | "Welcome back!" |
| Excited | streak continues, new feature | faster bounce, cheeks pulse (`c360-pulse` on cheek ellipses) | 0.6s, repeats x2 | "🔥 {n}-day streak!" |
| Proud | level up, mission/goal completed, beats dept average | gentle scale-up (`c360-pop`) + gold tag glow (`--shadow-glow-primary`) | 0.5s in, hold 3s | "You're a {tier} now." |
| Curious | empty state, onboarding, new unexplored page | head-tilt (CSS `rotate(-6deg)` transform on `.bob`, 0.3s ease) | hold until dismissed | "Want to try a quick quest?" |
| Thinking | quiz question pending, error state | slow sway (custom 2s `translateX(±2px)`) | while waiting | "Take your time…" |
| Sleeping | 90s+ idle | brows raised off, eyelids closed (swap `.eye` circles to a flat line via a `sleeping` class overriding `cy`/`ry`), small "Zzz" text, breathing slows (animation-duration 6s) | until interaction | "Zzz…" |
| Motivating | streak at risk (played yesterday, not yet today, >6pm local) | brow/wing tap loop (`c360-bounce` slow, 1.2s) | while condition holds | "Don't lose your streak — 2 minutes is all it takes." |
| Celebrating | badge/stamp earned, level up | `c360-pop` + confetti burst (reuse `.like-burst` emoji-burst pattern from `Home.tsx` `toggleLike`, `styles.css` `like-burst` keyframe) | 0.7–1.2s | "🎉 New stamp!" |
| Encouraging | returning after 7+ days, failed quiz attempt | soft wing-wave (`rotate` keyframe ±8deg, 1s, x2) | 2s | "Good to have you back — a lot's happened." |

## 5. Engagement design

- **Streak system** — already exists (`dailyBoost.ts`): `getStreak`, `markPlayedToday`,
  `hasPlayedToday`. Genki should *read* this, not reimplement it. Add one function,
  `isStreakAtRisk(employeeId)` → true if `hasPlayedToday()` is false and local time is past 18:00, to
  drive the Motivating state.
- **Reward loop** — quiz/mini-game XP already flows through `/quizzes/.../attempt` → `points_awarded`
  (PlayLearn.tsx:55-64). Genki's Celebrating toast rides on that existing response, no new backend call.
- **Re-engagement for inactive users** — new `genki-last-seen-{employeeId}` localStorage timestamp,
  updated on every mount of `Shell`. Compare on next mount to classify 1-2 day vs 7+ day return, as in
  §3. This is purely client-side (consistent with how `dailyBoost.ts` already does everything in
  `localStorage`, no backend schema change needed).
- **Personalized reactions** — use `employee.name.split(' ')[0]` (already used this way in
  `Home.tsx:157`) in Genki's copy for warmth: "Nice work, {firstName}."
- **Progress celebration hierarchy** — toast for small wins (connection accepted, quiz correct), modal
  only for things that already feel like a milestone in the existing UI (new stamp, level tier change,
  7-day streak) — don't modal-interrupt for small stuff, or Genki becomes the thing users dismiss on
  reflex.
- **Habit building** — Motivating state + one toast per day max for "don't lose your streak", suppressed
  entirely if `hasPlayedToday()` is already true. No stacking multiple nags.

## 6. Implementation

### File layout (new files only, nothing existing is restructured)

```
src/
  genki/
    GenkiContext.tsx      # state machine + last-seen/streak-risk logic
    GenkiDock.tsx         # the persistent sidebar avatar
    GenkiToast.tsx         # transient top-right reaction bubble
    GenkiCelebration.tsx   # modal for big moments, reuses .modal-overlay
    genki.css              # new states on top of the existing genki.svg idle anim
    messages.ts            # the copy table from §3, keyed by event name
```

### State management

A single small context, not Redux — matches `EmployeeContext.tsx`'s existing pattern exactly:

```tsx
// src/genki/GenkiContext.tsx
import { createContext, useContext, useState, type ReactNode } from 'react'

export type GenkiState =
  | 'idle' | 'happy' | 'excited' | 'proud' | 'curious'
  | 'thinking' | 'sleeping' | 'motivating' | 'celebrating' | 'encouraging'

interface GenkiMessage { state: GenkiState; text: string; surface: 'toast' | 'modal' | 'dock' }

interface GenkiContextValue {
  state: GenkiState
  message: GenkiMessage | null
  react: (msg: GenkiMessage) => void
  clear: () => void
}

const GenkiContext = createContext<GenkiContextValue | null>(null)

export function GenkiProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GenkiState>('idle')
  const [message, setMessage] = useState<GenkiMessage | null>(null)

  const react = (msg: GenkiMessage) => {
    setState(msg.state)
    setMessage(msg)
    if (msg.surface === 'toast') {
      window.setTimeout(() => { setMessage(null); setState('idle') }, 5500)
    }
  }
  const clear = () => { setMessage(null); setState('idle') }

  return (
    <GenkiContext.Provider value={{ state, message, react, clear }}>
      {children}
    </GenkiContext.Provider>
  )
}

export function useGenki() {
  const ctx = useContext(GenkiContext)
  if (!ctx) throw new Error('useGenki must be used within GenkiProvider')
  return ctx
}
```

Wrap it the same way `EmployeeProvider` wraps `Shell` in `App.tsx:94-99` — nest it *inside*
`EmployeeProvider` since Genki's logic needs `employee`:

```tsx
// App.tsx — around line 94
export default function App() {
  return (
    <EmployeeProvider>
      <GenkiProvider>
        <Shell />
      </GenkiProvider>
    </EmployeeProvider>
  )
}
```

### Mount points

```tsx
// Shell(), App.tsx:75-91 — add GenkiDock as a Sidebar sibling, GenkiToast/Celebration at shell level
return (
  <div className="app-shell">
    <Sidebar page={page} onNavigate={setPage} />
    <main className="main">
      <Topbar page={page} employee={employee} onCheckin={() => setShowCheckin(true)} />
      <div className="page-stage" key={page}>
        <ErrorBoundary label={pageTitle}>{renderPage()}</ErrorBoundary>
      </div>
    </main>
    {showCheckin && <CheckinDialog employee={employee} onClose={() => setShowCheckin(false)} />}
    <DailyBoostPopup employeeId={employee.id} onPlay={() => setPage('play')} />
    <ChatWidget page={page} employee={employee} onNavigate={setPage} />
    <AskDgsWidget />
    <GenkiDock employee={employee} />
    <GenkiToast />
    <GenkiCelebration />
  </div>
)
```

`GenkiDock.tsx` itself goes in the `Sidebar`, not floating — pass it down, or render it as a fixed-position
element whose desktop position (`position: fixed; left: 16px; bottom: 140px`) visually sits inside the
sidebar column (sidebar is 248px wide, so `left:16px` lands inside it) without needing to thread props
through `Sidebar.tsx`. Simpler than modifying `Sidebar.tsx` directly, and avoids merge conflicts with
sidebar-owned state (`role-switcher`, `showPlayBadge`).

### Event wiring — example (streak + badge)

```tsx
// PlayLearn.tsx — inside answer(), after line 63 (setStreak(markPlayedToday(employee.id)))
const { react } = useGenki()
// ...
if (res.points_awarded > 0) {
  setPassport((p) => (p ? { ...p, xp: p.xp + res.points_awarded } : p))
  react({ state: 'celebrating', surface: 'toast', text: `Nailed it! +${res.points_awarded} XP.` })
}
```

```tsx
// Passport.tsx — inside refresh(), after line 29 (setNewStamps(result.newly_earned_stamps))
if (result.newly_earned_stamps.length > 0) {
  react({ state: 'celebrating', surface: 'modal', text: `New stamp: ${result.newly_earned_stamps[0]}!` })
}
```

### Idle/sleeping detection

```tsx
// src/genki/useIdle.ts
import { useEffect, useRef } from 'react'
import { useGenki } from './GenkiContext'

export function useIdleGenki(idleMs = 90_000) {
  const { react, clear, state } = useGenki()
  const timer = useRef<number>()

  useEffect(() => {
    const reset = () => {
      if (state === 'sleeping') clear()
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(
        () => react({ state: 'sleeping', surface: 'dock', text: 'Zzz…' }),
        idleMs,
      )
    }
    reset()
    const events = ['mousemove', 'keydown', 'scroll', 'click']
    events.forEach((e) => window.addEventListener(e, reset))
    return () => {
      events.forEach((e) => window.removeEventListener(e, reset))
      window.clearTimeout(timer.current)
    }
  }, [state]) // eslint-disable-line react-hooks/exhaustive-deps
}
```

### CSS — new file `src/genki/genki.css`, imported once from `GenkiDock.tsx`

Reuses existing tokens/keyframes rather than inventing new ones:

```css
.genki-dock {
  position: fixed; left: 16px; bottom: 140px; z-index: 40; /* below modal(50)/panels(10000+) */
  width: 64px; height: 64px; cursor: pointer; filter: drop-shadow(var(--shadow-sm));
  transition: transform .2s var(--apple-ease);
}
.genki-dock:hover { transform: scale(1.08) translateY(-2px); }
.genki-dock.state-sleeping { animation: none; opacity: .7; }
.genki-dock.state-excited { animation: c360-bounce .6s ease-in-out 2; }
.genki-dock.state-proud { animation: c360-pop .5s var(--apple-ease) both; }
.genki-dock.state-curious { transform: rotate(-6deg); }

.genki-toast {
  position: fixed; top: 84px; right: 24px; z-index: 30; max-width: 260px;
  display: flex; gap: 10px; align-items: flex-start; padding: 10px 14px;
  background: #fff; border: 1px solid var(--line); border-radius: var(--radius-md);
  box-shadow: var(--shadow-md); animation: c360-fadein .25s var(--apple-ease) both;
  font-size: var(--text-sm); color: var(--ink);
}
.genki-toast img { width: 36px; height: 36px; flex: 0 0 auto; }

.genki-modal-mascot { width: 96px; height: 96px; margin: 0 auto 10px; display: block; }

@media (max-width: 780px) {
  .genki-dock { left: auto; right: 16px; bottom: 88px; width: 44px; height: 44px; }
  .genki-toast { top: 10px; right: 10px; left: 10px; max-width: none; }
}
@media (prefers-reduced-motion: reduce) {
  .genki-dock, .genki-toast { animation: none !important; transition: none !important; }
}
```

The SVG itself already guards `prefers-reduced-motion` internally (`genki.svg`'s `<style>` block), so the
state-specific wrapper animations above just need their own guard, shown.

### Accessibility

- `GenkiToast`/`GenkiCelebration` text must be in a live region: `role="status" aria-live="polite"` on
  the toast container so screen readers announce it without stealing focus.
- `GenkiDock` is `role="button" aria-label="Genki, your companion — currently {state}"`, keyboard
  focusable (`tabIndex=0`), `Enter`/`Space` triggers whatever the dock's default click action is (e.g.
  open a one-line tip).
- Never make Genki the *only* channel for information that matters (badge earned, error) — it always
  mirrors something already visible in the page (the `.callout`, the `.stamp-grid`, the XP bar), so a
  user who never sees it loses nothing functional, consistent with `prefers-reduced-motion` already
  honored in the SVG.

## 7. Scalability note

Every event in §3 funnels through the single `react({ state, surface, text })` call and the
`messages.ts` copy table — adding a new reaction later is one new entry plus one call site, never a new
component or CSS surface.
