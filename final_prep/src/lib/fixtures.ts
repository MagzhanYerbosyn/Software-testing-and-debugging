import type { Attempt, McqQuestion, OpenQuestion } from './types'

// Invented questions for tests only.
export const mcq = (id: string, topic_id = 'api', correct_index = 0): McqQuestion => ({
  id, topic_id, kind: 'mcq', prompt: `Prompt ${id}`, explanation: `Because ${id}`,
  options: [`${id} w`, `${id} x`, `${id} y`, `${id} z`], correct_index, parts: null,
})

export const open = (id: string, topic_id = 'api'): OpenQuestion => ({
  id, topic_id, kind: 'open', prompt: `Prompt ${id}`, explanation: null, options: null, correct_index: null,
  parts: [
    { label: 'a', prompt: `Part a of ${id}`, points: 3, answer: `Model a of ${id}` },
    { label: 'b', prompt: `Part b of ${id}`, points: 2, answer: `Model b of ${id}` },
  ],
})

export const attempt = (question_id: string, earned: number, possible: number, day: number): Attempt => ({
  id: `${question_id}-${day}`, question_id, mode: 'practice', mock_id: null, earned, possible,
  created_at: `2026-01-${String(day).padStart(2, '0')}T10:00:00Z`,
})
