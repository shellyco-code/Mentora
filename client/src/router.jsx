import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import LandingPage from './pages/LandingPage'
import Login from './pages/Login'
import Signup from './pages/Signup'
import NotFound from './pages/NotFound'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Profile = lazy(() => import('./pages/Profile'))
const ResumeUpload = lazy(() => import('./pages/ResumeUpload'))
const Quiz = lazy(() => import('./pages/Quiz'))
const Roadmap = lazy(() => import('./pages/Roadmap'))
const Progress = lazy(() => import('./pages/Progress'))
const Jobs = lazy(() => import('./pages/Jobs'))
const JobFit = lazy(() => import('./pages/JobFit'))

const FullscreenLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-canvas">
    <div
      className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin"
      aria-label="Loading"
    />
  </div>
)

const PrivateRoute = ({ children }) => {
  const { currentUser, loading } = useAuth()
  if (loading) return <FullscreenLoader />
  return currentUser ? children : <Navigate to="/login" replace />
}

const PublicOnlyRoute = ({ children }) => {
  const { currentUser, loading } = useAuth()
  if (loading) return <FullscreenLoader />
  return currentUser ? <Navigate to="/dashboard" replace /> : children
}

const ROUTE_TITLES = {
  '/': 'Mentora — AI Career Coach',
  '/login': 'Log in · Mentora',
  '/signup': 'Sign up · Mentora',
  '/dashboard': 'Dashboard · Mentora',
  '/profile': 'Profile · Mentora',
  '/resume': 'Resume analysis · Mentora',
  '/quiz': 'Skill quiz · Mentora',
  '/roadmap': 'Roadmap · Mentora',
  '/progress': 'Progress · Mentora',
  '/jobs': 'Jobs · Mentora',
  '/job-fit': 'Job fit · Mentora'
}

const AppRouter = () => {
  const location = useLocation()

  useEffect(() => {
    document.title = ROUTE_TITLES[location.pathname] || 'Mentora'
  }, [location.pathname])

  return (
    <Suspense fallback={<FullscreenLoader />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
        <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />

        <Route path="/dashboard" element={
          <PrivateRoute><Dashboard /></PrivateRoute>
        } />
        <Route path="/profile" element={
          <PrivateRoute><Profile /></PrivateRoute>
        } />
        <Route path="/resume" element={
          <PrivateRoute><ResumeUpload /></PrivateRoute>
        } />
        <Route path="/quiz" element={
          <PrivateRoute><Quiz /></PrivateRoute>
        } />
        <Route path="/roadmap" element={
          <PrivateRoute><Roadmap /></PrivateRoute>
        } />
        <Route path="/progress" element={
          <PrivateRoute><Progress /></PrivateRoute>
        } />
        <Route path="/jobs" element={
          <PrivateRoute><Jobs /></PrivateRoute>
        } />
        <Route path="/job-fit" element={
          <PrivateRoute><JobFit /></PrivateRoute>
        } />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

export default AppRouter
