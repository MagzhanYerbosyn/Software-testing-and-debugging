// @vitest-environment jsdom
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { DataProvider } from '../data/DataProvider'
import * as api from '../lib/api'
import { attempt, mcq, open } from '../lib/fixtures'
import type { Question } from '../lib/types'
import Practice from './Practice'

vi.mock('../lib/api')
vi.mock('../lib/supabase', () => ({ supabase: {} }))

function show(url: string, questions: Question[]) {
  vi.mocked(api.fetchQuestions).mockResolvedValue(questions)
  render(
    <MemoryRouter initialEntries={[url]}>
      <DataProvider><Practice /></DataProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.clearAllMocks()
  vi.mocked(api.fetchTopics).mockResolvedValue([{ id: 'api', title: 'API testing', sort: 1 }])
  vi.mocked(api.fetchAttempts).mockResolvedValue([])
  vi.mocked(api.saveAttempts).mockResolvedValue()
})

it('a correct choice says so, shows the explanation and saves 1 of 1', async () => {
  show('/practice?topic=api', [mcq('q')])
  expect(await screen.findByText('Prompt q')).toBeInTheDocument()
  expect(screen.queryByText('Because q')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: /q w/ }))
  expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent('Correct')
  expect(screen.getByText('Because q')).toBeInTheDocument()
  expect(api.saveAttempts).toHaveBeenCalledWith([
    expect.objectContaining({ question_id: 'q', mode: 'practice', mock_id: null, earned: 1, possible: 1 }),
  ])
  expect(await screen.findByText('Saved')).toBeInTheDocument()
})

it('a wrong choice marks the right answer in words and cannot be changed', async () => {
  show('/practice?topic=api', [mcq('q')])
  await userEvent.click(await screen.findByRole('button', { name: /q x/ }))
  expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent('Incorrect')
  expect(screen.getByRole('button', { name: /q w.*Correct answer/ })).toBeDisabled()
  expect(screen.getByRole('button', { name: /q x.*Your answer/ })).toBeDisabled()
  expect(api.saveAttempts).toHaveBeenCalledTimes(1)
})

it('an open question hides the model answer, then saves the sum of part scores', async () => {
  show('/practice?topic=api', [open('o')])
  await userEvent.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'mine')
  expect(screen.queryByText('Model a of o')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Show model answer' }))
  expect(screen.getByText('Model a of o')).toBeInTheDocument()
  const a = within(screen.getByRole('group', { name: 'Points for part (a)' }))
  expect(a.getAllByRole('radio').map((o) => (o as HTMLInputElement).value)).toEqual(['0', '1', '2', '3'])
  await userEvent.click(a.getByRole('radio', { name: '3' }))
  await userEvent.click(within(screen.getByRole('group', { name: 'Points for part (b)' })).getByRole('radio', { name: '1' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save score' }))
  expect(api.saveAttempts).toHaveBeenCalledWith([expect.objectContaining({ question_id: 'o', earned: 4, possible: 5 })])
  expect(screen.queryByRole('button', { name: 'Save score' })).toBeNull()
})

it('a failed save offers Retry, which sends the same id', async () => {
  vi.mocked(api.saveAttempts).mockRejectedValueOnce(new Error('offline'))
  show('/practice?topic=api', [mcq('q')])
  await userEvent.click(await screen.findByRole('button', { name: /q w/ }))
  expect(await screen.findByText(/Could not save/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('Saved')).toBeInTheDocument()
  const [first, second] = vi.mocked(api.saveAttempts).mock.calls
  expect(second[0][0].id).toBe(first[0][0].id)
})

it('an unsaved result is sent again with the next answer', async () => {
  vi.mocked(api.saveAttempts).mockRejectedValueOnce(new Error('offline'))
  show('/practice?topic=api', [mcq('q'), mcq('q')])
  await userEvent.click(await screen.findByRole('button', { name: /q w/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Next question' }))
  await userEvent.click(screen.getByRole('button', { name: /q w/ }))
  expect(vi.mocked(api.saveAttempts).mock.calls[1][0]).toHaveLength(2)
})

it('an empty or unknown topic says so', async () => {
  show('/practice?topic=nope', [mcq('q')])
  expect(await screen.findByText('No questions here yet')).toBeInTheDocument()
})

it('mistakes mode shows only mistakes and keeps its list while you answer', async () => {
  vi.mocked(api.fetchAttempts).mockResolvedValue([attempt('bad', 0, 1, 1), attempt('good', 1, 1, 1)])
  show('/practice?mistakes=1', [mcq('bad'), mcq('good'), mcq('new')])
  expect(await screen.findByText('Prompt bad')).toBeInTheDocument()
  expect(screen.getByText('Question 1 of 1')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /bad w/ }))
  expect(await screen.findByText('Saved')).toBeInTheDocument()
  expect(screen.getByText('Prompt bad')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Finish' }))
  expect(screen.getByRole('heading', { name: 'You scored 1 of 1' })).toBeInTheDocument()
})

it('a revealed answer must be scored before moving on, so points are not lost', async () => {
  show('/practice?topic=api', [open('o')])
  await userEvent.click(await screen.findByRole('button', { name: 'Show model answer' }))
  expect(screen.queryByRole('button', { name: /Finish|Skip/ })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Save score' }))
  expect(screen.getByRole('button', { name: 'Finish' })).toBeInTheDocument()
})

it('a slow failure is not reported when a later save already sent the result', async () => {
  let failFirst = () => {}
  vi.mocked(api.saveAttempts).mockImplementationOnce(() => new Promise((_, reject) => { failFirst = () => reject(new Error('timeout')) }))
  show('/practice?topic=api', [mcq('q'), mcq('q')])
  await userEvent.click(await screen.findByRole('button', { name: /q w/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Next question' }))
  await userEvent.click(screen.getByRole('button', { name: /q w/ }))
  expect(await screen.findByText('Saved')).toBeInTheDocument()
  await act(async () => failFirst())
  expect(screen.queryByText(/Could not save/)).toBeNull()
})

it('the strip records each result as you go', async () => {
  show('/practice?topic=api', [mcq('q'), mcq('q')])
  expect(await screen.findByRole('img', { name: '2 not answered' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /q x/ }))
  expect(screen.getByRole('img', { name: '1 wrong, 1 not answered' })).toBeInTheDocument()
})

it('number keys choose the option shown in that place and Enter moves on', async () => {
  show('/practice?topic=api', [mcq('q'), mcq('q')])
  await screen.findByText('Prompt q')
  await userEvent.keyboard('{Enter}')
  expect(screen.getByText('Question 1 of 2')).toBeInTheDocument()
  const place = screen.getAllByRole('listitem').findIndex((li) => li.textContent!.includes('q w'))
  await userEvent.keyboard(String(place + 1))
  expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent('Correct')
  await userEvent.keyboard('4')
  expect(api.saveAttempts).toHaveBeenCalledTimes(1)
  await userEvent.keyboard('{Enter}')
  expect(screen.getByText('Question 2 of 2')).toBeInTheDocument()
})

it('keys typed into a long answer stay in the answer', async () => {
  show('/practice?topic=api', [open('o'), open('o')])
  const box = await screen.findByRole('textbox', { name: 'Your answer' })
  await userEvent.type(box, '1{Enter}2')
  expect(box).toHaveValue('1\n2')
  expect(screen.getByText('Question 1 of 2')).toBeInTheDocument()
})
