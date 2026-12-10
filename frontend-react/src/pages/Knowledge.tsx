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
  'How do I submit an expense claim?',
  'What learning budget do I have?',
]

export function Knowledge() {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState<AskResult | null>(null)
  const [loading, setLoading] = useState(false)

  const ask = async (q: string) => {
    setLoading(true)
    setQuestion(q)
    const res = await api.post<AskResult>('/ask-dgs', { question: q })
    setResult(res)
    setLoading(false)
  }

  return (
    <div>
      <h1>Ask DGS</h1>
      <p className="muted">Answers only from the approved knowledge base — never invented. Every answer is cited.</p>

      <div className="card">
        <div className="row">
          <input
            placeholder="Ask about hybrid work, leave, expenses, benefits, learning…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && ask(question)}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" onClick={() => ask(question)} disabled={loading || !question}>
            Ask
          </button>
        </div>
        <div style={{ marginTop: 10 }}>
          {SUGGESTIONS.map((s) => (
            <span key={s} className="tag blue" style={{ cursor: 'pointer' }} onClick={() => ask(s)}>
              {s}
            </span>
          ))}
        </div>
      </div>

      {loading && <p className="muted">Searching the knowledge base…</p>}

      {result && !loading && (
        <div className="card">
          {!result.answer_found ? (
            <div className="reason">{result.message}</div>
          ) : (
            result.documents?.map((doc, i) => (
              <div key={i} style={{ marginBottom: 14 }}>
                <div style={{ fontWeight: 700 }}>{doc.title}</div>
                <p>{doc.content}</p>
                <div className="muted">
                  Source: {doc.source} · Owner: {doc.owner} · Effective: {doc.effective_date}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
