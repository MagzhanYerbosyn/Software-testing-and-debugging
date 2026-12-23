// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import * as api from './lib/api'
import { attempt, mcq } from './lib/fixtures'
import { supabase } from './lib/supabase'

vi.mock('./lib/api')
vi.mock('./lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signInWithOAuth: vi.fn(async () => ({ error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
  },
}))

const session = (user: object | null) =>
  vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: user && { user } }, error: null } as never)

const show = () => render(<MemoryRouter><App /></MemoryRouter>)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.fetchTopics).mockResolvedValue([
    { id: 'api', title: 'API testing', sort: 1 },
    { id: 'recap', title: 'Recap', sort: 2 },
  ])
  vi.mocked(api.fetchQuestions).mockResolvedValue([mcq('q1'), mcq('q2')])
  vi.mocked(api.fetchAttempts).mockResolvedValue([])
})

it('signed-out visitors see only the sign-in page and nothing is fetched', async () => {
  session(null)
  show()
  await userEvent.click(await screen.findByRole('button', { name: 'Sign in with Google' }))
  expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google', options: { redirectTo: window.location.origin },
  })
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(api.fetchQuestions).not.toHaveBeenCalled()
})

it('topic cards show coverage; empty topics are not links', async () => {
  session({ id: 'u1', email: 'a@example.com' })
  show()
  expect(await screen.findByRole('link', { name: /^API testing.*0 of 2 answered/ })).toHaveAttribute('href', '/practice?topic=api')
  expect(screen.getByText('No questions yet')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Recap/ })).toBeNull()
})

it('a failed load explains itself and can be retried', async () => {
  session({ id: 'u1' })
  vi.mocked(api.fetchQuestions).mockRejectedValueOnce(new Error('offline'))
  show()
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the questions')
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('link', { name: /^API testing/ })).toBeInTheDocument()
})

it('the privacy page opens without signing in and loads no questions', async () => {
  session(null)
  render(<MemoryRouter initialEntries={['/privacy']}><App /></MemoryRouter>)
  expect(await screen.findByRole('heading', { name: 'Privacy policy' })).toBeInTheDocument()
  expect(api.fetchQuestions).not.toHaveBeenCalled()
})

it('the sign-in page links to the privacy policy', async () => {
  session(null)
  show()
  expect(await screen.findByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy')
})

it('home leads with the weakest topic and the mock exam', async () => {
  session({ id: 'u1' })
  vi.mocked(api.fetchAttempts).mockResolvedValue([attempt('q1', 0, 1, 1), attempt('q2', 1, 1, 1)])
  show()
  expect(await screen.findByRole('link', { name: /Weakest topic.*API testing.*50%/ })).toHaveAttribute('href', '/practice?topic=api')
  expect(screen.getByRole('link', { name: /Take a mock exam/ })).toHaveAttribute('href', '/mock')
  expect(screen.getByRole('img', { name: '1 correct, 1 wrong' })).toBeInTheDocument()
})
