import { Link, NavLink, Outlet } from 'react-router'
import { useUser } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'

const tab = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center border-b-2 font-medium ${isActive ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`

export default function Layout() {
  const user = useUser()
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 px-4 sm:flex-nowrap">
          <Link to="/" className="flex min-h-11 items-center font-bold">Testing Final Prep</Link>
          <nav className="order-last flex w-full gap-5 sm:order-none sm:w-auto">
            <NavLink to="/" end className={tab}>Topics</NavLink>
            <NavLink to="/mock" className={tab}>Mock exam</NavLink>
            <NavLink to="/progress" className={tab}>Progress</NavLink>
          </nav>
          <button className="ml-auto min-h-11 text-muted hover:text-ink" title={user?.email} onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-8 pb-20"><Outlet /></main>
    </>
  )
}
