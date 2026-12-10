import { useMemo, useState } from 'react'
import { dailyIndex } from '../dailyBoost'

const MATCH_EMOJI = ['🤝', '🧠', '✨', '🚀', '🌈', '🏆']

function shuffled<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function MemoryMatchGame({ onWin }: { onWin: () => void }) {
  const [deck, setDeck] = useState(() => shuffled([...MATCH_EMOJI, ...MATCH_EMOJI]))
  const [flipped, setFlipped] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [won, setWon] = useState(false)

  const reset = () => {
    setDeck(shuffled([...MATCH_EMOJI, ...MATCH_EMOJI]))
    setFlipped([])
    setMatched([])
    setMoves(0)
    setWon(false)
  }

  const flip = (i: number) => {
    if (won || flipped.includes(i) || matched.includes(i) || flipped.length === 2) return
    const next = [...flipped, i]
    setFlipped(next)
    if (next.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = next
      if (deck[a] === deck[b]) {
        const newMatched = [...matched, a, b]
        setMatched(newMatched)
        setFlipped([])
        if (newMatched.length === deck.length) {
          setWon(true)
          onWin()
        }
      } else {
        setTimeout(() => setFlipped([]), 650)
      }
    }
  }

  return (
    <div>
      {won && (
        <div className="callout" style={{ marginBottom: 10 }}>
          🎉 Solved in {moves} moves! <button className="btn btn-secondary" style={{ marginLeft: 10 }} onClick={reset}>Play again</button>
        </div>
      )}
      <div className="memory-grid">
        {deck.map((emoji, i) => {
          const isUp = flipped.includes(i) || matched.includes(i)
          return (
            <button key={i} className={`memory-card ${isUp ? 'up' : ''} ${matched.includes(i) ? 'matched' : ''}`} onClick={() => flip(i)}>
              {isUp ? emoji : '❔'}
            </button>
          )
        })}
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Moves: {moves}</p>
    </div>
  )
}

const WYR_PAIRS: [string, string][] = [
  ['Async deep-work days', 'Spontaneous hallway chats'],
  ['Camera-on every meeting', 'Camera-off, voice-only'],
  ['Learn by reading docs', 'Learn by pairing with someone'],
  ['One big yearly offsite', 'Monthly small team meetups'],
  ['A mentor who challenges you', 'A mentor who cheers you on'],
  ['Clean inbox, messy desk', 'Messy inbox, clean desk'],
  ['Present live', 'Record and share a video'],
  ['Work from a noisy café', 'Work from a silent room'],
]

export function WouldYouRatherGame({ onAnswer }: { onAnswer: () => void }) {
  const startIndex = useMemo(() => dailyIndex(WYR_PAIRS.length), [])
  const [index, setIndex] = useState(startIndex)
  const [picked, setPicked] = useState<0 | 1 | null>(null)
  const [answered, setAnswered] = useState(0)

  const pick = (choice: 0 | 1) => {
    if (picked !== null) return
    setPicked(choice)
    setAnswered((a) => a + 1)
    onAnswer()
  }

  const next = () => {
    setIndex((i) => (i + 1) % WYR_PAIRS.length)
    setPicked(null)
  }

  const [a, b] = WYR_PAIRS[index]

  return (
    <div>
      <div className="wyr-options">
        <button className={`wyr-option ${picked === 0 ? 'picked' : ''}`} disabled={picked !== null} onClick={() => pick(0)}>
          {a}
        </button>
        <span className="wyr-or">or</span>
        <button className={`wyr-option ${picked === 1 ? 'picked' : ''}`} disabled={picked !== null} onClick={() => pick(1)}>
          {b}
        </button>
      </div>
      {picked !== null && (
        <>
          <div className="reason">Nice — {answered} answered this session. No right answers here, just vibes. 😄</div>
          <button className="btn btn-secondary" style={{ marginTop: 10 }} onClick={next}>
            Next round →
          </button>
        </>
      )}
    </div>
  )
}
