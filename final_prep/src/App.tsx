import { Navigate, Route, Routes } from 'react-router'
import { AuthProvider, useUser } from './auth/AuthProvider'
import Layout from './components/Layout'
import { DataProvider } from './data/DataProvider'
import Home from './pages/Home'
import Mock from './pages/Mock'
import Practice from './pages/Practice'
import Privacy from './pages/Privacy'
import Progress from './pages/Progress'
import SignIn from './pages/SignIn'

export default function App() {
  return (
    <Routes>
      <Route path="/privacy" element={<Privacy />} />
      <Route path="*" element={<AuthProvider><Gate /></AuthProvider>} />
    </Routes>
  )
}

function Gate() {
  const user = useUser()
  if (user === undefined) return <p className="mt-24 text-center text-muted">Loading…</p>
  if (user === null) return <SignIn />
  return (
    // Keyed by user, so switching accounts never shows the previous person's results.
    <DataProvider key={user.id}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="practice" element={<Practice />} />
          <Route path="mock" element={<Mock />} />
          <Route path="progress" element={<Progress />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  )
}
