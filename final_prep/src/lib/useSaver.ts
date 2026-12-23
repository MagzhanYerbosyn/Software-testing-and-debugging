import { useCallback, useRef, useState } from 'react'
import { useData } from '../data/DataProvider'
import { saveAttempts } from './api'
import type { NewAttempt } from './types'

export type SaveState = 'idle' | 'saving' | 'saved' | 'error'

/** Saves results, keeping anything that failed so the next save or a retry sends it again. */
export function useSaver() {
  const { addAttempts } = useData()
  const pending = useRef<NewAttempt[]>([])
  const [status, setStatus] = useState<SaveState>('idle')

  const flush = useCallback(async (): Promise<boolean> => {
    const batch = pending.current
    setStatus('saving')
    try {
      await saveAttempts(batch)
    } catch {
      // A later save may already have sent this batch.
      if (batch.some((a) => pending.current.includes(a))) setStatus('error')
      return false
    }
    const sent = new Set(batch.map((a) => a.id))
    pending.current = pending.current.filter((a) => !sent.has(a.id))
    addAttempts(batch)
    if (!pending.current.length) setStatus('saved')
    return true
  }, [addAttempts])

  const save = useCallback(
    (attempts: NewAttempt[]) => {
      const known = new Set(pending.current.map((a) => a.id))
      pending.current = [...pending.current, ...attempts.filter((a) => !known.has(a.id))]
      return flush()
    },
    [flush],
  )

  return { status, save, retry: flush }
}
