// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { DataProvider } from '../data/DataProvider'
import * as api from '../lib/api'
import { attempt, mcq } from '../lib/fixtures'
import Progress from './Progress'

vi.mock('../lib/api')
vi.mock('../lib/supabase', () => ({ supabase: {} }))

const show = () => render(<MemoryRouter><DataProvider><Progress /></DataProvider></MemoryRouter>)

beforeEach(() => {
  vi.mocked(api.fetchTopics).mockResolvedValue([
    { id: 'api', title: 'API testing', sort: 1 },
    { id: 'design', title: 'Test design', sort: 2 },
    { id: 'recap', title: 'Recap', sort: 3 },
  ])
  vi.mocked(api.fetchQuestions).mockResolvedValue([mcq('a'), mcq('d1', 'design'), mcq('d2', 'design'), mcq('r', 'recap')])
})

it('shows percent per topic, weakest first, and what is not practised yet', async () => {
  vi.mocked(api.fetchAttempts).mockResolvedValue([attempt('a', 1, 1, 1), attempt('d1', 1, 1, 1), attempt('d2', 0, 1, 1)])
  show()
  const rows = await screen.findAllByRole('row')
  expect(rows.slice(1).map((r) => r.textContent)).toEqual([
    expect.stringMatching(/Test design.*50%/), expect.stringMatching(/API testing.*100%/),
  ])
  expect(screen.getByRole('link', { name: 'Retry 1 mistake' })).toHaveAttribute('href', '/practice?mistakes=1')
  expect(screen.getByRole('link', { name: 'Recap' })).toHaveAttribute('href', '/practice?topic=recap')
})

it('with no attempts it invites the user to practise', async () => {
  vi.mocked(api.fetchAttempts).mockResolvedValue([])
  show()
  expect(await screen.findByText(/Answer a few questions/)).toBeInTheDocument()
  expect(screen.queryByRole('table')).toBeNull()
})
