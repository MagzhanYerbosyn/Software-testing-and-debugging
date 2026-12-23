import { v4, v5 } from 'uuid'
import { optionOrder, possiblePoints, shuffle } from './quiz'
import type { NewAttempt, Question } from './types'

export const MOCK = { mcq: 10, open: 3, minutes: 60 }

export type MockState = {
  id: string
  deadline: number
  questionIds: string[]
  optionOrders: Record<string, number[]>
  choices: Record<string, number>
  texts: Record<string, string>
  selfScores: Record<string, number>
  phase: 'answering' | 'scoring' | 'done'
  /** The question on screen, so a reload returns to it. */
  current?: number
}

export function createMock(questions: Question[], now: number, rng?: () => number): MockState {
  const mcqs = shuffle(questions.filter((q) => q.kind === 'mcq'), rng).slice(0, MOCK.mcq)
  const opens = shuffle(questions.filter((q) => q.kind === 'open'), rng).slice(0, MOCK.open)
  return {
    id: v4(),
    deadline: now + MOCK.minutes * 60_000,
    questionIds: [...mcqs, ...opens].map((q) => q.id),
    optionOrders: Object.fromEntries(mcqs.map((q) => [q.id, optionOrder(q, rng)])),
    choices: {},
    texts: {},
    selfScores: {},
    phase: 'answering',
  }
}

export function remainingMs(state: Pick<MockState, 'deadline'>, now: number): number {
  return Math.max(0, state.deadline - now)
}

/** Attempt ids derive from the exam and question, so saving twice cannot duplicate results. */
export function toAttempts(state: MockState, questions: Question[]): NewAttempt[] {
  const byId = new Map(questions.map((q) => [q.id, q]))
  return state.questionIds.flatMap((id) => {
    const q = byId.get(id)
    if (!q) return []
    const earned = q.kind === 'mcq' ? Number(state.choices[id] === q.correct_index) : (state.selfScores[id] ?? 0)
    return [{ id: v5(id, state.id), question_id: id, mode: 'mock', mock_id: state.id, earned, possible: possiblePoints(q) }]
  })
}
