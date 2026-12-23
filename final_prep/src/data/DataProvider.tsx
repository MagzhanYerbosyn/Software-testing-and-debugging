import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { fetchAttempts, fetchQuestions, fetchTopics } from '../lib/api'
import type { Attempt, NewAttempt, Question, Topic } from '../lib/types'

type Data = { topics: Topic[]; questions: Question[]; attempts: Attempt[] }
type DataContext = Data & { addAttempts(attempts: NewAttempt[]): void }

const Context = createContext<DataContext | null>(null)

export function useData(): DataContext {
  const value = useContext(Context)
  if (!value) throw new Error('useData needs a DataProvider')
  return value
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [tries, setTries] = useState(0)

  useEffect(() => {
    let current = true
    Promise.all([fetchTopics(), fetchQuestions(), fetchAttempts()]).then(
      ([topics, questions, attempts]) => current && setData({ topics, questions, attempts }),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [tries])

  const addAttempts = useCallback((added: NewAttempt[]) => {
    const created_at = new Date().toISOString()
    setData((d) => {
      if (!d) return d
      const known = new Set(d.attempts.map((a) => a.id))
      return { ...d, attempts: [...d.attempts, ...added.filter((a) => !known.has(a.id)).map((a) => ({ ...a, created_at }))] }
    })
  }, [])

  if (failed)
    return (
      <div role="alert" className="mx-auto mt-24 max-w-xl px-5">
        <h1>Could not load the questions</h1>
        <p className="my-5 text-muted">Check your connection. If it keeps happening, the free database may be paused, so tell whoever runs this site.</p>
        <button
          className="btn btn-primary"
          onClick={() => {
            setFailed(false)
            setTries((n) => n + 1)
          }}
        >
          Try again
        </button>
      </div>
    )
  if (!data) return <p className="mt-24 text-center text-muted">Loading questions…</p>
  return <Context value={{ ...data, addAttempts }}>{children}</Context>
}
