import { NavLink, Outlet } from 'react-router'
import { useUser } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'

export default function Layout() {
  const user = useUser()
  return (
    <>
      <header className="site-header">
        <div className="bar">
          <span className="brand">Testing Final Prep</span>
          <nav>
            <NavLink to="/" end>Topics</NavLink>
            <NavLink to="/mock">Mock exam</NavLink>
            <NavLink to="/progress">Progress</NavLink>
          </nav>
          <button className="link" title={user?.email} onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </header>
      <main><Outlet /></main>
    </>
  )
}
