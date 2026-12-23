export type Topic = { id: string; title: string; sort: number }
export type OpenPart = { label: string; prompt: string; points: number; answer: string }

type Base = { id: string; topic_id: string; prompt: string; explanation: string | null }
export type McqQuestion = Base & { kind: 'mcq'; options: string[]; correct_index: number; parts: null }
export type OpenQuestion = Base & { kind: 'open'; options: null; correct_index: null; parts: OpenPart[] }
export type Question = McqQuestion | OpenQuestion

export type NewAttempt = {
  id: string
  question_id: string
  mode: 'practice' | 'mock'
  mock_id: string | null
  earned: number
  possible: number
}
export type Attempt = NewAttempt & { created_at: string }
