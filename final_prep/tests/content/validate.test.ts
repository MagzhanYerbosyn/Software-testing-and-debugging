import { expect, it } from 'vitest'
import { validate } from '../../scripts/lib/validate.ts'
import type { McqQuestion, OpenQuestion, Question } from '../../src/lib/types.ts'

const mcq: McqQuestion = {
  id: 'm1', topic_id: 'api', kind: 'mcq', prompt: 'P', explanation: null,
  options: ['a', 'b', 'c', 'd'], correct_index: 0, parts: null,
}
const open: OpenQuestion = {
  id: 'o1', topic_id: 'api', kind: 'open', prompt: 'P', explanation: null,
  options: null, correct_index: null, parts: [{ label: 'a', prompt: 'Q', points: 2, answer: 'A' }],
}

it('accepts a valid set', () => {
  expect(validate([mcq, open], ['api'])).toEqual([])
})

it.each<[string, Question[], RegExp]>([
  ['duplicate id', [mcq, mcq], /m1.*duplicate id/],
  ['unknown topic', [{ ...mcq, topic_id: 'nope' }], /m1.*unknown topic/],
  ['correct_index out of range', [{ ...mcq, correct_index: 4 }], /m1.*correct_index/],
  ['duplicate options', [{ ...mcq, options: ['a', 'a', 'c', 'd'] }], /m1.*duplicate options/],
  ['not exactly 4 options', [{ ...mcq, options: ['a', 'b', 'c'] }], /m1.*4 options/],
  ['no parts', [{ ...open, parts: [] }], /o1.*no parts/],
  ['points not above 0', [{ ...open, parts: [{ ...open.parts[0], points: 0 }] }], /o1.*points/],
  ['empty prompt', [{ ...mcq, prompt: ' ' }], /m1.*empty prompt/],
])('reports %s', (_name, questions, message) => {
  const errors = validate(questions, ['api'])
  expect(errors).toHaveLength(1)
  expect(errors[0]).toMatch(message)
})
