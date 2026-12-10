export interface Employee {
  id: number
  name: string
  email: string
  role_title: string
  department: string
  location: string
  work_mode: string
  user_role: string
  avatar_initials: string
  onboarding_completed: number
  [key: string]: unknown
}

export interface MentoringPreferences {
  is_mentor: number
  is_mentee: number
  preferred_mode: string
}

export interface FullProfile extends Employee {
  skills_offer: string[]
  skills_develop: string[]
  interests: string[]
  learning_goals: string[]
  mentoring: MentoringPreferences | null
}

export interface DirectoryEntry extends Employee {
  interests: string[]
  mentoring: MentoringPreferences | null
}

export interface Match {
  employee_id: number
  name: string
  role_title: string
  department: string
  location: string
  work_mode: string
  skills_offer: string[]
  interests: string[]
  shared_interests: string[]
  is_mentor: boolean
  is_mentee: boolean
  score_percent: number
  why: string[]
}

export interface ConnectionRequest {
  id: number
  requester_id: number
  recipient_id: number
  reason: string
  note: string
  status: string
  created_at: string
  requester_name: string
  requester_role_title: string
  requester_department: string
  requester_avatar_initials: string
}

export interface MentoringSession {
  id: number
  mentor_id: number
  mentee_id: number
  mode: string
  topic: string
  status: string
  created_at: string
  mentor_name: string
  mentor_avatar_initials: string
  mentee_name: string
  mentee_avatar_initials: string
}

export interface Opportunity {
  type: 'mentor' | 'community' | 'mission'
  title: string
  target: Record<string, unknown>
  score_percent: number
  why: string[]
}

export interface CommunityMemberPreview {
  id: number
  name: string
  avatar_initials: string
}

export interface Community {
  id: number
  name: string
  description: string
  category: string
  member_count: number
  is_member?: boolean
  members_preview?: CommunityMemberPreview[]
}

export interface Mission {
  id: number
  title: string
  description: string
  category: string
  duration_days: number
  difficulty: string
  points_available: number
  completion_criteria: string
  status: string
}

export interface MissionMember {
  employee_id: number
  role: string
  name: string
  location: string
  work_mode: string
}

export interface MissionContribution {
  id: number
  mission_id: number
  employee_id: number
  title: string
  description: string
  status: string
}

export interface MissionProgress {
  mission: Mission
  progress: number
  members: MissionMember[]
  contributions: MissionContribution[]
}

export interface Experience {
  id: number
  employee_id: number
  title: string
  company: string
  start_date: string
  end_date: string | null
  description: string
  created_at: string
}

export interface SerendipityMatch {
  id: number
  employee_id: number
  match_employee_id: number
  week_key: string
  score_percent: number
  why: string[]
  icebreakers: string[]
  status: 'pending' | 'accepted' | 'snoozed' | 'skipped'
  created_at: string
  match_name: string
  match_role_title: string
  match_department: string
  match_avatar_initials: string
}

export interface MediaItem {
  id: number
  employee_id?: number
  employee_name?: string
  avatar_initials?: string
  role_title?: string
  department?: string
  media_type: 'photo' | 'video' | 'text'
  filename: string | null
  original_name: string | null
  caption?: string | null
  like_count?: number
  liked_by_me?: boolean
  created_at: string
  url: string | null
  storage_location?: string
}

export interface Achievement {
  id: number
  code: string
  name: string
  description: string
  icon: string
  earned_at?: string
}

export interface Passport {
  xp: number
  earned: Achievement[]
  locked: Achievement[]
}

export interface Quiz {
  id: number
  title: string
  description: string
}

export interface QuizQuestion {
  id: number
  quiz_id: number
  question: string
  options: string[]
  correct_index: number
}

export interface Insights {
  active_employees: number
  meaningful_connections: number
  cross_team_connections: number
  mentoring_participation: number
  community_participation: number
  mission_completion_rate: number
  knowledge_contributions: number
  recognition_activity: number
  learning_participation: number
  participation_by_work_mode: Record<string, number>
  contribution_mix: Record<string, number>
  department_breakdown: { department: string; employee_count: number }[]
  location_breakdown: { location: string; employee_count: number }[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}

export interface PersonalInsights {
  department: string
  mine: {
    connections: number
    cross_team_connections: number
    mentoring_sessions: number
    communities: number
    validated_contributions: number
    quiz_attempts: number
    quiz_correct: number
    checkins: number
    xp: number
  }
  department_average: {
    avg_connections: number
    avg_xp: number
  }
}
