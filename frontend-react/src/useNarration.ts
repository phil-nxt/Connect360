import { useEffect, useState } from 'react'
import { api } from './api'

/** Turns an already-computed reasons list into a warm sentence via Bedrock.
 * Falls back to the raw reasons if Bedrock/credentials are unavailable. */
export function useNarration(prompt: string | null, fallback: string) {
  const [text, setText] = useState(fallback)

  useEffect(() => {
    if (!prompt) {
      setText(fallback)
      return
    }
    let cancelled = false
    api
      .post<{ text: string }>('/narrate', { prompt, fallback })
      .then((res) => {
        if (!cancelled) setText(res.text)
      })
      .catch(() => {
        if (!cancelled) setText(fallback)
      })
    return () => {
      cancelled = true
    }
  }, [prompt, fallback])

  return text
}
