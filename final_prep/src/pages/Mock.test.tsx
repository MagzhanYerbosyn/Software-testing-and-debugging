// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DataProvider } from '../data/DataProvider'
import * as api from '../lib/api'
import { mcq, open } from '../lib/fixtures'
import type { Question } from '../lib/types'
import Mock from './Mock'

let userId = 'u1'
vi.mock('../lib/api')
vi.mock('../lib/supabase', () => ({ supabase: {} }))
vi.mock('../auth/AuthProvider', () => ({ useUser: () => ({ id: userId }) }))

const START = Date.parse('2026-01-10T10:00:00Z')
const MINUTE = 60_000

async function show(questions: Question[] = [mcq('m1'), mcq('m2'), open('o1')]) {
  vi.mocked(api.fetchQuestions).mockResolvedValue(questions)
  render(<MemoryRouter><DataProvider><Mock /></DataProvider></MemoryRouter>)
  await waitFor(() => expect(screen.queryByText('Loading questions…')).toBeNull())
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const type = (text: string) => fireEvent.change(screen.getByRole('textbox', { name: 'Your answer' }), { target: { value: text } })

async function finishAll() {
  await show()
  click('Start mock exam')
  click(/m1 w/)
  click(/m2 x/)
  type('my answer')
  click('Finish exam')
  fireEvent.change(screen.getByRole('combobox', { name: 'Points for part (a)' }), { target: { value: '3' } })
  click('Save score')
  click('See results')
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: START })
  vi.stubGlobal('scrollTo', vi.fn())
  localStorage.clear()
  userId = 'u1'
  vi.mocked(api.fetchTopics).mockResolvedValue([])
  vi.mocked(api.fetchAttempts).mockResolvedValue([])
  vi.mocked(api.saveAttempts).mockResolvedValue()
})
afterEach(() => vi.useRealTimers())

it('describes the exam it will really give when there are few questions', async () => {
  await show()
  expect(screen.getByText(/2 multiple-choice and 1 long-answer/)).toBeInTheDocument()
})

it('with no questions it cannot be started', async () => {
  await show([])
  expect(screen.getByText('No questions here yet')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Start mock exam' })).toBeNull()
})

it('shows no answers while answering, and choices can be changed', async () => {
  await show()
  click('Start mock exam')
  click(/m1 x/)
  click(/m1 w/)
  expect(screen.getByRole('button', { name: /m1 w/ })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByText(/Correct answer|Because m1|Model answer/)).toBeNull()
  expect(screen.queryByRole('button', { name: 'Show model answer' })).toBeNull()
})

it('coming back restores answers and the original deadline', async () => {
  await show()
  click('Start mock exam')
  click(/m1 w/)
  type('half an answer')
  cleanup()
  vi.setSystemTime(START + 20 * MINUTE)
  await show()
  expect(screen.getByRole('timer')).toHaveTextContent('40:00')
  expect(screen.getByRole('button', { name: /m1 w/ })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('textbox')).toHaveValue('half an answer')
})

it('counts down and ends the exam at the deadline', async () => {
  await show()
  click('Start mock exam')
  type('mine')
  act(() => vi.advanceTimersByTime(59 * MINUTE))
  expect(screen.getByRole('timer')).toHaveTextContent('1:00')
  act(() => vi.advanceTimersByTime(MINUTE))
  expect(screen.getByRole('heading', { name: 'Score your long answers' })).toBeInTheDocument()
})

it('waking after the deadline ends the exam', async () => {
  await show()
  click('Start mock exam')
  vi.setSystemTime(START + 300 * MINUTE)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(screen.queryByRole('timer')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Score your long answers' })).toBeInTheDocument()
})

it('Finish asks first when questions are unanswered', async () => {
  await show()
  click('Start mock exam')
  click(/m1 w/)
  click('Finish exam')
  expect(screen.getByRole('alert')).toHaveTextContent('2 questions are unanswered')
  click('Keep going')
  expect(screen.getByRole('timer')).toBeInTheDocument()
  click('Finish exam')
  click('Finish anyway')
  expect(screen.queryByRole('timer')).toBeNull()
})

it('results wait until every written answer is scored; blank ones count as 0', async () => {
  await show([open('o1'), open('o2')])
  click('Start mock exam')
  fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'mine' } })
  click('Finish exam')
  click('Finish anyway')
  expect(screen.getByText('You gave yourself 0 of 5')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'See results' })).toBeDisabled()
  click('Save score')
  expect(screen.getByRole('button', { name: 'See results' })).toBeEnabled()
})

it('totals both kinds, saves them, reveals answers and clears the stored exam', async () => {
  await finishAll()
  expect(screen.getByRole('heading', { name: 'You scored 4 of 7' })).toBeInTheDocument()
  expect(screen.getByText('Because m1')).toBeInTheDocument()
  expect(await screen.findByText('Saved')).toBeInTheDocument()
  expect(vi.mocked(api.saveAttempts).mock.calls[0][0]).toHaveLength(3)
  expect(localStorage).toHaveLength(0)
})

it('a failed save survives a reload and is sent again with the same ids', async () => {
  vi.mocked(api.saveAttempts).mockRejectedValue(new Error('offline'))
  await finishAll()
  const alert = await screen.findByRole('alert')
  within(alert).getByRole('button', { name: 'Retry' })
  expect(localStorage).toHaveLength(1)
  cleanup()
  vi.mocked(api.saveAttempts).mockResolvedValue()
  await show()
  expect(await screen.findByText('Saved')).toBeInTheDocument()
  const calls = vi.mocked(api.saveAttempts).mock.calls
  const ids = (i: number) => calls.at(i)![0].map((a) => a.id)
  expect(ids(-1)).toEqual(ids(0))
  expect(localStorage).toHaveLength(0)
})

it('another user on the same browser does not see the stored exam', async () => {
  await show()
  click('Start mock exam')
  cleanup()
  userId = 'u2'
  await show()
  expect(screen.getByRole('button', { name: 'Start mock exam' })).toBeInTheDocument()
})

it('unreadable stored data is ignored', async () => {
  localStorage.setItem('mock:u1', '{oops')
  await show()
  expect(screen.getByRole('button', { name: 'Start mock exam' })).toBeInTheDocument()
})

it('typing without a pause neither stops the clock nor extends the exam', async () => {
  await show([open('o1')])
  click('Start mock exam')
  const typeFor = (ms: number) => {
    for (let t = 0; t < ms && screen.queryByRole('timer'); t += 500) {
      type(`text ${t} ${Date.now()}`)
      act(() => vi.advanceTimersByTime(500))
    }
  }
  typeFor(10 * MINUTE)
  expect(screen.getByRole('timer')).toHaveTextContent('50:00')
  typeFor(50 * MINUTE)
  expect(screen.queryByRole('timer')).toBeNull()
})
