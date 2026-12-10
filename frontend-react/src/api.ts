// import.meta.env.BASE_URL mirrors vite.config.ts's `base` so fetches still resolve
// under the workshop proxy's /app/5173/ prefix, which nginx now preserves rather than strips.
const BASE = `${import.meta.env.BASE_URL}api`

async function toError(res: Response, method: string, path: string): Promise<Error> {
  const detail = await res.json().then((body) => body?.detail, () => undefined)
  return new Error(typeof detail === 'string' ? detail : `${method} ${path} failed: ${res.status}`)
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    throw await toError(res, init?.method ?? 'GET', path)
  }
  return res.json() as Promise<T>
}

async function upload<T>(path: string, file: File, fields?: Record<string, string>): Promise<T> {
  const form = new FormData()
  form.append('file', file)
  for (const [key, value] of Object.entries(fields ?? {})) form.append(key, value)
  const res = await fetch(`${BASE}${path}`, { method: 'POST', body: form })
  if (!res.ok) {
    throw await toError(res, 'POST', path)
  }
  return res.json() as Promise<T>
}

// Reads a `text/event-stream` response of `data: {...}\n\n` frames, calling onEvent per frame.
async function stream(
  path: string,
  body: unknown,
  onEvent: (data: Record<string, unknown>) => void,
): Promise<void> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok || !res.body) {
    throw await toError(res, 'POST', path)
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const frames = buffer.split('\n\n')
    buffer = frames.pop() ?? ''
    for (const frame of frames) {
      const line = frame.trim()
      if (!line.startsWith('data:')) continue
      try {
        onEvent(JSON.parse(line.slice('data:'.length).trim()))
      } catch {
        // ignore malformed frame
      }
    }
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, file: File, fields?: Record<string, string>) => upload<T>(path, file, fields),
  stream,
}

// Backend returns media URLs rooted at /api/media/... — resolve them under the same
// workshop proxy prefix as everything else instead of hardcoding an absolute path.
export const mediaUrl = (url: string) => `${BASE}${url.replace(/^\/api/, '')}`
