import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'

export type User = { id: string; email?: string }

/** undefined while the saved session is being read, null when signed out. */
const Context = createContext<User | null | undefined>(undefined)

export const useUser = () => useContext(Context)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>()

  useEffect(() => {
    supabase.auth.getSession().then(
      ({ data }) => setUser(data.session?.user ?? null),
      () => setUser(null),
    )
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  return <Context value={user}>{children}</Context>
}
