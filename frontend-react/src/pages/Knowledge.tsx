import { useState } from 'react'
import { api } from '../api'

interface Doc {
  title: string
  content: string
  source: string
  owner: string
  effective_date: string
  url: string
}

interface AskResult {
  answer_found: boolean
  message?: string
  documents?: Doc[]
}

const SUGGESTIONS = [
  'What is the hybrid work policy?',
  'How do I find learning opportunities?',
  'How do I claim expenses?',
]

const CATEGORIES = [
  { icon: '📚', title: 'Learning & growth', blurb: 'Connect360 learning paths, mentoring, skills and career pathways.' },
  { icon: '🏢', title: 'Ways of working', blurb: 'Hybrid arrangements, office access and collaboration norms.' },
  { icon: '🧭', title: 'People support', blurb: 'Onboarding, benefits, wellbeing and where to get help.' },
]

export function Knowledge() {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState<AskResult | null>(null)
  const [loading, setLoading] = useState(false)

  const ask = async (q: string) => {
    if (!q.trim()) return
    setLoading(true)
    setQuestion(q)
    const res = await api.post<AskResult>('/ask-dgs', { question: q })
    setResult(res)
    setLoading(false)
  }

  return (
    <div>
      <h1>Ask DGS</h1>
      <p className="muted">Search the approved knowledge base for policy, process and growth questions.</p>

      <div className="card">
        <div className="row">
          <input
            placeholder="Ask about leave, hybrid work, learning, expenses…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && ask(question)}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" onClick={() => ask(question)} disabled={loading || !question}>
            Search
          </button>
        </div>

        {!result && !loading && (
          <div className="reason" style={{ marginTop: 10 }}>
            Try: {SUGGESTIONS.map((s, i) => (
              <span key={s}>
                <span style={{ cursor: 'pointer', fontWeight: 700 }} onClick={() => ask(s)}>{s}</span>
                {i < SUGGESTIONS.length - 1 ? ' · ' : ''}
              </span>
            ))}
          </div>
        )}

        {loading && <p className="muted" style={{ marginTop: 10 }}>Searching the knowledge base…</p>}

        {result && !loading && (
          <div style={{ marginTop: 12 }}>
            {!result.answer_found ? (
              <div className="reason">{result.message}</div>
            ) : (
              result.documents?.map((doc, i) => (
                <div key={i} className="reason" style={{ marginBottom: 10 }}>
                  <b>{doc.title}</b>
                  <p>{doc.content}</p>
                  <div className="muted" style={{ fontSize: 11 }}>
                    Source: {doc.source} · Owner: {doc.owner}
                    {doc.effective_date ? ` · Effective: ${doc.effective_date}` : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        <p className="muted" style={{ fontSize: 11, marginTop: 12 }}>
          Answers come only from approved, versioned Connect360 knowledge sources with citations,
          effective dates and an escalation path to the policy owner. Nothing here is invented.
        </p>
      </div>

      <div className="grid grid-3">
        {CATEGORIES.map((c) => (
          <div key={c.title} className="card">
            <b>{c.icon} {c.title}</b>
            <p className="muted" style={{ fontSize: 12 }}>{c.blurb}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
