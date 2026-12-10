import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Employee, Quiz, QuizQuestion } from '../types'

interface AttemptResult {
  is_correct: boolean
  points_awarded: number
  already_attempted: boolean
  correct_index: number
  newly_earned_stamps: string[]
}

export function PlayLearn({ employee }: { employee: Employee }) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [results, setResults] = useState<Record<number, AttemptResult>>({})
  const [selected, setSelected] = useState<Record<number, number>>({})

  useEffect(() => {
    api.get<Quiz[]>('/quizzes').then((qs) => {
      setQuizzes(qs)
      if (qs[0]) api.get<QuizQuestion[]>(`/quizzes/${qs[0].id}/questions`).then(setQuestions)
    })
  }, [])

  const answer = async (question: QuizQuestion) => {
    const idx = selected[question.id]
    if (idx === undefined) return
    const res = await api.post<AttemptResult>(
      `/quizzes/${question.quiz_id}/questions/${question.id}/attempt`,
      { employee_id: employee.id, selected_index: idx },
    )
    setResults((prev) => ({ ...prev, [question.id]: res }))
  }

  return (
    <div>
      <h1>Play & Learn</h1>
      <p className="muted">Brain-spark quizzes — +5 XP per correct first attempt, duplicate-safe.</p>

      {quizzes[0] && (
        <div className="card">
          <h2>{quizzes[0].title}</h2>
          <p className="muted">{quizzes[0].description}</p>
        </div>
      )}

      {questions.map((q) => {
        const result = results[q.id]
        return (
          <div key={q.id} className="card">
            <div style={{ fontWeight: 700, marginBottom: 10 }}>{q.question}</div>
            {q.options.map((opt, i) => (
              <label key={i} style={{ display: 'block', marginBottom: 6, fontWeight: 400, fontSize: 13 }}>
                <input
                  type="radio"
                  name={`q-${q.id}`}
                  style={{ width: 'auto', marginRight: 8 }}
                  disabled={!!result}
                  checked={selected[q.id] === i}
                  onChange={() => setSelected((prev) => ({ ...prev, [q.id]: i }))}
                />
                {opt}
              </label>
            ))}
            {!result ? (
              <button className="btn btn-primary" onClick={() => answer(q)} disabled={selected[q.id] === undefined}>
                Submit answer
              </button>
            ) : (
              <div className={result.is_correct ? 'callout' : 'reason'}>
                {result.is_correct ? '✓ Correct!' : `Not quite — correct answer: ${q.options[result.correct_index]}`}
                {result.points_awarded > 0 && ` (+${result.points_awarded} XP)`}
                {result.newly_earned_stamps.length > 0 && ` — new stamp(s): ${result.newly_earned_stamps.join(', ')}`}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
