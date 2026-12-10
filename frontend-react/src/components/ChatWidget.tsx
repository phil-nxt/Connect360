import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { ChatMessage, Employee } from '../types'
import { NAV_PAGES, type PageKey } from '../nav'
import { GENKI_SVG } from '../genki/messages'

const SUGGESTIONS: Record<PageKey, string[]> = {
  home: ['What should I focus on this week?', 'How many Impact XP do I have?'],
  people: ['Why was this person matched to me?', 'What happens after I send a connection request?'],
  requests: ['How do I accept a connection request?', 'What is a mentoring-session request?'],
  opportunities: ['Why was this opportunity recommended to me?', 'How do I join a community from here?'],
  missions: ['How do I submit a mission contribution?', 'How much XP is this mission worth?'],
  clubs: ['How do I join a hobby club?', 'Can I be in more than one community?'],
  passport: ['How do I earn the next stamp?', 'What is Impact XP used for?'],
  play: ['How do I earn the Curious Mind stamp?', 'How many XP is a quiz question worth?'],
  growth: ['How do I request a mentoring session?', 'Who are the available managers?'],
  knowledge: ['What is the hybrid work policy?', 'How do I claim expenses?'],
  insights: ['What do these engagement metrics mean?', 'Is this data about me personally?'],
  profile: ['How do I control what is discoverable about me?', 'How do I update my skills?'],
}

function sessionId(): string {
  const key = 'c360_chat_session_id'
  let id = sessionStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem(key, id)
  }
  return id
}

export function ChatWidget({
  page,
  employee,
}: {
  page: PageKey
  employee: Employee
  onNavigate: (page: PageKey) => void
}) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, open])

  const send = async (text: string) => {
    if (!text.trim() || sending) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text }, { role: 'assistant', text: '' }])
    setSending(true)

    try {
      await api.stream(
        '/chat/stream',
        { message: text, session_id: sessionId(), actor_id: String(employee.id), page },
        (event) => {
          if (typeof event.delta === 'string') {
            setMessages((prev) => {
              const next = [...prev]
              next[next.length - 1] = { role: 'assistant', text: next[next.length - 1].text + event.delta }
              return next
            })
          }
        },
      )
    } catch {
      setMessages((prev) => {
        const next = [...prev]
        next[next.length - 1] = {
          role: 'assistant',
          text: "I couldn't reach Genki just now. Please try again shortly.",
        }
        return next
      })
    } finally {
      setSending(false)
    }
  }

  const pageTitle = NAV_PAGES.find((p) => p.key === page)?.title ?? ''
  const suggestions = SUGGESTIONS[page] ?? []

  return (
    <>
      <button className="genki-standing" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close Genki chat' : 'Open Genki chat'}>
        <div className="genki-figure-3d">
          <div className="genki-figure-3d-inner">
            <img src={GENKI_SVG} alt="" />
          </div>
        </div>
        <div className="genki-ground-shadow" />
        {open && <span className="genki-standing-close" aria-hidden="true">✕</span>}
      </button>

      {open && (
        <div className="chat-panel">
          <div className="chat-panel-header">
            <div className="row" style={{ gap: 8 }}>
              <img src={GENKI_SVG} alt="" className="genki-chat-avatar" />
              <div>
                <b>Genki</b>
                <div className="muted" style={{ fontSize: 11 }}>Currently on: {pageTitle}</div>
              </div>
            </div>
            <button className="btn btn-ghost" style={{ padding: '4px 10px' }} onClick={() => setOpen(false)}>
              ✕
            </button>
          </div>

          <div className="chat-panel-body" ref={scrollRef}>
            {messages.length === 0 && (
              <div className="reason">
                Hi, I'm Genki 🐣 — ask me anything about connections, missions, your Impact XP,
                communities, Ask DGS policies, or engagement insights. I'll pull real answers from
                KONNEKT's own data.
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`chat-bubble chat-bubble-${m.role}`}>
                {m.text || (sending && i === messages.length - 1 ? '…' : '')}
              </div>
            ))}
          </div>

          {messages.length === 0 && suggestions.length > 0 && (
            <div className="chat-suggestions">
              {suggestions.map((s) => (
                <button key={s} className="btn btn-secondary" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="chat-panel-input row">
            <input
              placeholder="Ask about this page, or anything in KONNEKT…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send(input)}
              style={{ flex: 1 }}
            />
            <button className="btn btn-primary" onClick={() => send(input)} disabled={sending || !input.trim()}>
              Send
            </button>
          </div>
          <div className="muted" style={{ fontSize: 11, padding: '0 14px 10px' }}>
            Policy question? Use the ❔ Ask DGS icon in the bottom-left for the full knowledge base view.
          </div>
        </div>
      )}
    </>
  )
}
