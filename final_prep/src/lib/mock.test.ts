import { expect, it } from 'vitest'
import { mcq, open } from './fixtures'
import { createMock, remainingMs, toAttempts } from './mock'

const pool = [
  ...Array.from({ length: 15 }, (_, i) => mcq(`m${i}`)),
  ...Array.from({ length: 6 }, (_, i) => open(`o${i}`)),
]

it('createMock picks 10 mcq then 3 open, with a 60 minute deadline', () => {
  const state = createMock(pool, 1000)
  expect(state.questionIds.map((id) => id[0]).join('')).toBe('mmmmmmmmmmooo')
  expect(new Set(state.questionIds).size).toBe(13)
  expect(state.deadline).toBe(1000 + 3_600_000)
  expect(state.phase).toBe('answering')
  expect(Object.keys(state.optionOrders)).toHaveLength(10)
})

it('createMock uses what exists when there are fewer questions', () => {
  expect([...createMock([open('o'), mcq('m')], 0).questionIds]).toEqual(['m', 'o'])
})

it('remainingMs is 0 after the deadline', () => {
  const state = createMock(pool, 0)
  expect(remainingMs(state, 600_000)).toBe(3_000_000)
  expect(remainingMs(state, 9_999_999)).toBe(0)
})

const answered = () => {
  const questions = [mcq('right', 'api', 2), mcq('wrong', 'api', 2), mcq('blank'), open('o1'), open('o2')]
  const state = {
    ...createMock(questions, 0),
    questionIds: questions.map((q) => q.id),
    choices: { right: 2, wrong: 0 },
    selfScores: { o1: 4 },
  }
  return { state, questions }
}

it('toAttempts scores mcq 1 or 0, open by self-score, and unanswered 0', () => {
  const { state, questions } = answered()
  const attempts = toAttempts(state, questions)
  expect(attempts.map((a) => [a.question_id, a.earned, a.possible])).toEqual([
    ['right', 1, 1], ['wrong', 0, 1], ['blank', 0, 1], ['o1', 4, 5], ['o2', 0, 5],
  ])
  expect(attempts.every((a) => a.mode === 'mock' && a.mock_id === state.id)).toBe(true)
})

it('toAttempts gives the same distinct UUIDs when called twice', () => {
  const { state, questions } = answered()
  const ids = toAttempts(state, questions).map((a) => a.id)
  expect(toAttempts(state, questions).map((a) => a.id)).toEqual(ids)
  expect(new Set(ids).size).toBe(5)
  expect(ids[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
})

it('toAttempts skips a question that has since been removed', () => {
  const { state, questions } = answered()
  expect(toAttempts(state, questions.slice(1))).toHaveLength(4)
})
