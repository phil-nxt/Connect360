import { useEffect, useState } from 'react'
import { api } from '../api'
import { useEmployee } from '../context/EmployeeContext'
import { useGenki } from '../genki/GenkiContext'
import { GenkiInlineBubble } from '../genki/GenkiInlineBubble'
import { GENKI_MESSAGES } from '../genki/messages'
import type { Employee } from '../types'

interface FormState {
  role_title: string
  department: string
  location: string
  work_mode: string
  skills_offer: string
  skills_develop: string
  interests: string
  tech_interests: string
  mentoring: 'mentor' | 'mentee' | 'both' | 'neither'
  preferred_mode: 'virtual' | 'in_person' | 'either'
  bio: string
}

const INITIAL: FormState = {
  role_title: '',
  department: '',
  location: '',
  work_mode: 'Hybrid',
  skills_offer: '',
  skills_develop: '',
  interests: '',
  tech_interests: '',
  mentoring: 'neither',
  preferred_mode: 'either',
  bio: '',
}

type Question = {
  key: keyof FormState
  title: string
  helper: string
  render: (value: string, set: (v: string) => void) => React.ReactNode
  required?: boolean
}

export function Onboarding({ employee }: { employee: Employee }) {
  const { updateEmployee } = useEmployee()
  const { react } = useGenki()
  const [form, setForm] = useState<FormState>(INITIAL)
  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [skipping, setSkipping] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    react(
      step === 0
        ? GENKI_MESSAGES.firstLogin(employee.name.split(' ')[0])
        : GENKI_MESSAGES.onboardingStep("You're doing great — almost there!"),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  const set = (key: keyof FormState) => (v: string) => setForm((prev) => ({ ...prev, [key]: v }))

  const questions: Question[] = [
    {
      key: 'role_title',
      title: "What's your job title / designation?",
      helper: 'This helps us match you with peers and subject-matter experts.',
      required: true,
      render: (v, s) => <input autoFocus value={v} onChange={(e) => s(e.target.value)} placeholder="e.g. Senior Analyst" />,
    },
    {
      key: 'department',
      title: 'Which department or discipline are you in?',
      helper: 'Used for cross-team matching and diversity of connections.',
      required: true,
      render: (v, s) => <input value={v} onChange={(e) => s(e.target.value)} placeholder="e.g. Technology, Creative, People" />,
    },
    {
      key: 'location',
      title: 'Where are you based?',
      helper: 'Helps surface both local and cross-location opportunities equally.',
      required: true,
      render: (v, s) => <input value={v} onChange={(e) => s(e.target.value)} placeholder="e.g. Bengaluru, London" />,
    },
    {
      key: 'work_mode',
      title: "What's your usual work mode?",
      helper: 'Remote and office colleagues get the same recommendations either way.',
      required: true,
      render: (v, s) => (
        <select value={v} onChange={(e) => s(e.target.value)}>
          <option value="Hybrid">Hybrid</option>
          <option value="Remote">Remote</option>
          <option value="Office">Office</option>
        </select>
      ),
    },
    {
      key: 'skills_offer',
      title: 'What skills can you offer to others?',
      helper: 'Comma-separated, e.g. "Python, Stakeholder Management, UX Research"',
      render: (v, s) => <input value={v} onChange={(e) => s(e.target.value)} placeholder="Skill, Skill, Skill" />,
    },
    {
      key: 'skills_develop',
      title: 'What skills or topics do you want to grow in?',
      helper: 'This drives your mentor and learning-opportunity matches the most.',
      render: (v, s) => <input value={v} onChange={(e) => s(e.target.value)} placeholder="Skill, Skill, Skill" />,
    },
    {
      key: 'interests',
      title: 'What are your interests outside direct work?',
      helper: 'Hobbies, causes, communities — the human stuff that sparks real conversations.',
      render: (v, s) => <input value={v} onChange={(e) => s(e.target.value)} placeholder="Hiking, Photography, Volunteering…" />,
    },
    {
      key: 'tech_interests',
      title: "What tech or tools are you curious about right now?",
      helper: 'GenAI, cloud, data, design tools — whatever you want to explore.',
      render: (v, s) => <input value={v} onChange={(e) => s(e.target.value)} placeholder="GenAI, Cloud Architecture, Figma…" />,
    },
    {
      key: 'mentoring',
      title: 'Are you open to mentoring, looking for a mentor, or both?',
      helper: 'You can change this later in My Profile & Privacy.',
      render: (v, s) => (
        <select value={v} onChange={(e) => s(e.target.value)}>
          <option value="neither">Not right now</option>
          <option value="mentor">I'd like to mentor others</option>
          <option value="mentee">I'm looking for a mentor</option>
          <option value="both">Both</option>
        </select>
      ),
    },
    {
      key: 'bio',
      title: 'Anything else worth knowing about you? (optional)',
      helper: 'A one-liner people can start a conversation from.',
      render: (v, s) => <textarea rows={3} value={v} onChange={(e) => s(e.target.value)} placeholder="Ask me about…" />,
    },
  ]

  const total = questions.length
  const current = questions[step]
  const value = form[current.key]
  const canAdvance = !current.required || value.trim().length > 0

  const next = () => setStep((s) => Math.min(s + 1, total - 1))
  const back = () => setStep((s) => Math.max(s - 1, 0))

  const submit = async () => {
    setSubmitting(true)
    setError(null)
    const split = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean)
    try {
      const updated = await api.post<Employee>(`/employees/${employee.id}/onboarding`, {
        role_title: form.role_title,
        department: form.department,
        location: form.location,
        work_mode: form.work_mode,
        skills_offer: split(form.skills_offer),
        skills_develop: split(form.skills_develop),
        interests: split(form.interests),
        tech_interests: split(form.tech_interests),
        is_mentor: form.mentoring === 'mentor' || form.mentoring === 'both',
        is_mentee: form.mentoring === 'mentee' || form.mentoring === 'both',
        preferred_mode: form.preferred_mode,
        bio: form.bio,
      })
      updateEmployee(updated)
      react(GENKI_MESSAGES.profileComplete())
    } catch (e) {
      setError((e as Error).message)
      react(GENKI_MESSAGES.actionFailed())
    } finally {
      setSubmitting(false)
    }
  }

  const skip = async () => {
    setSkipping(true)
    setError(null)
    try {
      const updated = await api.post<Employee>(`/employees/${employee.id}/onboarding/skip`)
      updateEmployee(updated)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSkipping(false)
    }
  }

  const isLast = step === total - 1

  return (
    <div className="login-screen">
      <div className="login-card" style={{ width: 520 }}>
        <div className="brand" style={{ padding: 0, marginBottom: 14 }}>
          <div className="brandmark">D</div>
          <div>
            <b style={{ color: 'var(--ink)' }}>Welcome to Connect360</b>
            <small style={{ color: 'var(--muted)' }}>LET'S BUILD YOUR PROFILE</small>
          </div>
        </div>

        <GenkiInlineBubble />

        <div className="muted" style={{ fontSize: 11.5, marginBottom: 6 }}>
          Question {step + 1} of {total}
        </div>
        <div className="progress-track" style={{ marginBottom: 18 }}>
          <span className="progress-fill" style={{ width: `${((step + 1) / total) * 100}%` }} />
        </div>

        <h1 style={{ fontSize: 19, marginBottom: 4 }}>{current.title}</h1>
        <p className="muted" style={{ marginTop: 0, marginBottom: 14 }}>{current.helper}</p>

        <div className="field">{current.render(value, set(current.key))}</div>

        {error && <div className="callout callout-error" role="alert">⚠ {error}</div>}

        <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
          <button className="btn btn-ghost" onClick={back} disabled={step === 0}>
            Back
          </button>
          {!isLast ? (
            <button className="btn btn-primary" onClick={next} disabled={!canAdvance}>
              Next
            </button>
          ) : (
            <button className="btn btn-primary" onClick={submit} disabled={submitting}>
              {submitting ? 'Saving…' : 'Finish & start matching'}
            </button>
          )}
        </div>
        <button className="btn btn-ghost" style={{ marginTop: 10, width: '100%', fontSize: 12.5 }} onClick={skip} disabled={skipping}>
          {skipping ? 'Skipping…' : 'Skip for now — I\'ll fill this in later from My Profile'}
        </button>

        <p className="muted" style={{ marginTop: 16, fontSize: 11.5 }}>
          Your answers power your Swipe to Connect matches and are visible to colleagues only as
          far as your privacy settings allow — adjustable anytime in My Profile & Privacy.
        </p>
      </div>
    </div>
  )
}
