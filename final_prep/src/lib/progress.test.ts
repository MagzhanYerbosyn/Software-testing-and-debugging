import { expect, it } from 'vitest'
import { attempt, mcq, open } from './fixtures'
import { accuracyByTopic, mistakes, outcomes, suggestTopic } from './progress'

const questions = [mcq('a1', 'api'), mcq('a2', 'api'), open('d1', 'design')]

it('accuracyByTopic counts only the latest attempt per question', () => {
  const attempts = [attempt('a1', 1, 1, 3), attempt('a1', 0, 1, 1), attempt('a2', 0, 1, 2), attempt('d1', 4, 5, 1)]
  expect(accuracyByTopic(attempts, questions)).toEqual([
    { topicId: 'api', earned: 1, possible: 2, percent: 50 },
    { topicId: 'design', earned: 4, possible: 5, percent: 80 },
  ])
})

it('mistakes lists questions whose latest attempt is below full marks', () => {
  const attempts = [attempt('a1', 0, 1, 1), attempt('a2', 1, 1, 1), attempt('d1', 4, 5, 1)]
  expect(mistakes(attempts, questions).map((q) => q.id)).toEqual(['a1', 'd1'])
})

it('a mistake answered correctly later leaves the list', () => {
  expect(mistakes([attempt('a1', 0, 1, 1), attempt('a1', 1, 1, 2)], questions)).toEqual([])
})

it('attempts on unpublished questions are ignored', () => {
  const attempts = [attempt('gone', 0, 1, 1)]
  expect(accuracyByTopic(attempts, questions)).toEqual([])
  expect(mistakes(attempts, questions)).toEqual([])
})

it('outcomes describes the latest attempt of every question', () => {
  const attempts = [attempt('a1', 0, 1, 1), attempt('a1', 1, 1, 2), attempt('d1', 4, 5, 1)]
  expect(outcomes(attempts, questions)).toEqual(['pass', 'todo', 'partial'])
  expect(outcomes([attempt('d1', 0, 5, 1)], [questions[2]])).toEqual(['fail'])
})

it('suggestTopic picks the weakest topic, then one with unanswered questions, then none', () => {
  const topics = [{ id: 'empty', title: 'E', sort: 0 }, { id: 'api', title: 'A', sort: 1 }, { id: 'design', title: 'D', sort: 2 }]
  expect(suggestTopic([], questions, topics)).toEqual({ topic: topics[1], percent: null })
  expect(suggestTopic([attempt('a1', 1, 1, 1), attempt('d1', 2, 5, 1)], questions, topics)).toEqual({ topic: topics[2], percent: 40 })
  expect(suggestTopic([attempt('a1', 1, 1, 1), attempt('d1', 5, 5, 1)], questions, topics)).toEqual({ topic: topics[1], percent: 100 })
  expect(suggestTopic([attempt('a1', 1, 1, 1), attempt('a2', 1, 1, 1), attempt('d1', 5, 5, 1)], questions, topics)).toBeNull()
})
