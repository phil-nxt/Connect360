import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Achievement, Employee, Passport, Quiz, QuizQuestion } from '../types'
import { levelInfo } from '../components/Widgets'
import { dailyIndex, getStreak, markPlayedToday } from '../dailyBoost'
import { MemoryMatchGame, WouldYouRatherGame } from '../components/MiniGames'
import { useGenki } from '../genki/GenkiContext'
import { GENKI_MESSAGES } from '../genki/messages'

interface AttemptResult {
  is_correct: boolean
  points_awarded: number
  already_attempted: boolean
  correct_index: number
  newly_earned_stamps: string[]
}

const QUEST_CODES: { code: string; blurb: string }[] = [
  { code: 'bridge_builder', blurb: 'Have a 15-minute exchange with someone from another team, market or discipline. Virtual or in person.' },
  { code: 'knowledge_spark', blurb: 'Share a shortcut, template, lesson or policy link that saves someone time.' },
  { code: 'brave_voice', blurb: 'Practise a 30-second introduction and one thoughtful question before your next conference.' },
]

export function PlayLearn({ employee }: { employee: Employee }) {
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Record<number, AttemptResult>>({})
  const [selectedIndex, setSelectedIndex] = useState<Record<number, number>>({})
  const [passport, setPassport] = useState<Passport | null>(null)
  const [achievementLookup, setAchievementLookup] = useState<Record<string, Achievement>>({})
  const [streak, setStreak] = useState(() => getStreak(employee.id))
  const { react } = useGenki()

  useEffect(() => {
    api.get<Quiz[]>('/quizzes').then((qs) => {
      const todays = qs[dailyIndex(qs.length)] ?? null
      setQuiz(todays)
      if (todays)
        api.get<QuizQuestion[]>(`/quizzes/${todays.id}/questions`).then((qqs) => {
          setQuestions(qqs)
          setIndex(dailyIndex(qqs.length))
          react(GENKI_MESSAGES.gameStarted())
        })
    })
    api.get<Passport>(`/employees/${employee.id}/passport`).then((p) => {
      setPassport(p)
      const all = [...p.earned, ...p.locked]
      setAchievementLookup(Object.fromEntries(all.map((a) => [a.code, a])))
    })
  }, [employee.id])

  const question = questions[index]
  const result = question ? results[question.id] : undefined

  const answer = async (q: QuizQuestion, optionIndex: number) => {
    if (results[q.id]) return
    setSelectedIndex((prev) => ({ ...prev, [q.id]: optionIndex }))
    const res = await api.post<AttemptResult>(
      `/quizzes/${q.quiz_id}/questions/${q.id}/attempt`,
      { employee_id: employee.id, selected_index: optionIndex },
    )
    setResults((prev) => ({ ...prev, [q.id]: res }))
    if (res.points_awarded > 0) {
      setPassport((p) => (p ? { ...p, xp: p.xp + res.points_awarded } : p))
    }
    const newStreak = markPlayedToday(employee.id)
    setStreak(newStreak)

    if (res.newly_earned_stamps.length > 0) {
      react(GENKI_MESSAGES.stampEarned(res.newly_earned_stamps[0]))
    } else if (res.is_correct) {
      react(GENKI_MESSAGES.gameCorrect(res.points_awarded))
    } else {
      react(GENKI_MESSAGES.gameIncorrect())
    }
    if (newStreak > 1 && newStreak > streak) {
      window.setTimeout(() => react(GENKI_MESSAGES.streakContinues(newStreak)), 2000)
    }
  }

  const next = () => setIndex((i) => (questions.length ? (i + 1) % questions.length : 0))

  const level = passport ? levelInfo(passport.xp) : null
  const markPlayed = () => setStreak(markPlayedToday(employee.id))

  return (
    <div>
      <h1>Play & Learn</h1>
      <p className="muted">Short, optional games that spark curiosity and help colleagues learn together.</p>

      <div className="grid grid-2">
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>🧠 Today's brain spark</h2>
            <span className="row" style={{ gap: 6 }}>
              {streak > 0 && <span className="tag gold">🔥 {streak}-day streak</span>}
              <span className="tag orange">{quiz?.title ?? '2 minutes'}</span>
            </span>
          </div>
          {!question ? (
            <p className="muted">No brain sparks available right now.</p>
          ) : (
            <>
              <p style={{ fontSize: 18, fontWeight: 750, marginTop: 14 }}>{question.question}</p>
              <div className="quiz-options">
                {question.options.map((opt, i) => {
                  const answered = !!result
                  const picked = selectedIndex[question.id]
                  const cls = !answered ? '' : i === result.correct_index ? 'correct' : i === picked ? 'wrong' : ''
                  return (
                    <button key={i} disabled={answered} className={cls} onClick={() => answer(question, i)}>
                      {String.fromCharCode(65 + i)}. {opt}
                    </button>
                  )
                })}
              </div>
              <div className="reason">
                {!result
                  ? 'Choose an answer to reveal a practical tip.'
                  : (result.is_correct ? 'Correct! ' : `Not quite — correct answer: ${question.options[result.correct_index]}. `) +
                    (result.points_awarded > 0 ? `+${result.points_awarded} XP. ` : '') +
                    (result.newly_earned_stamps.length > 0 ? `New stamp: ${result.newly_earned_stamps.join(', ')}.` : '')}
              </div>
              <button className="btn btn-secondary" style={{ marginTop: 12 }} onClick={next}>
                Next brain spark →
              </button>
            </>
          )}
        </div>

        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>Weekly team quest</h2>
            <span className="tag green">All work modes</span>
          </div>
          {QUEST_CODES.map(({ code, blurb }) => {
            const a = achievementLookup[code]
            return (
              <div key={code} className="quest-row">
                <div className="quest-emoji">{a?.icon ?? '🌟'}</div>
                <div>
                  <b>{a?.name ?? code}</b>
                  <p className="muted" style={{ fontSize: 12 }}>{blurb}</p>
                  <span className="tag blue">Earn the {a?.name ?? code} stamp</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>🃏 Memory Match</h2>
            <span className="tag blue">90 seconds</span>
          </div>
          <p className="muted" style={{ fontSize: 12.5 }}>Flip and match pairs — a quick dopamine break between meetings.</p>
          <MemoryMatchGame onWin={markPlayed} />
        </div>

        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>🤔 Would You Rather</h2>
            <span className="tag green">No wrong answers</span>
          </div>
          <p className="muted" style={{ fontSize: 12.5 }}>A light icebreaker — great to answer out loud with your team.</p>
          <WouldYouRatherGame onAnswer={markPlayed} />
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>Engagement game board</h2>
          <span className="tag blue">Your progress</span>
        </div>
        <div className="gameboard">
          <div>
            <span className="gamebig">🏆</span>
            <b>Curiosity League</b>
            <p className="muted" style={{ fontSize: 12 }}>Complete meaningful activities, not clicks or screen time.</p>
          </div>
          <div>
            <b>{level ? `${level.icon} ${level.name}` : 'Loading…'}</b>
            <div className="progress-track">
              <span className="progress-fill" style={{ width: `${level?.pct ?? 0}%` }} />
            </div>
            <span className="muted" style={{ fontSize: 12 }}>{level?.sub ?? ''}</span>
          </div>
          <div>
            <b>Team challenge</b>
            <p className="muted" style={{ fontSize: 12 }}>
              See Engagement Insights for aggregate team participation — individual scores are
              never published or ranked.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
