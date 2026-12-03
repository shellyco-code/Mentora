import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Sun, Moon } from 'lucide-react'
import { useAuth, getAuthErrorMessage } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import MentoraLogo from '../components/MentoraLogo'
import { Button, Card, Input } from '../components/ui'

const Signup = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signup, loginWithGoogle } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const validate = () => {
    const errs = {}
    if (!email.trim()) errs.email = 'Email is required.'
    if (password.length < 6) errs.password = 'Password must be at least 6 characters.'
    if (password !== confirm) errs.confirm = 'Passwords do not match.'
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading || !validate()) return
    setError('')
    setLoading(true)
    try {
      await signup(email.trim(), password)
      navigate('/profile')
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Failed to create account.'))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    if (loading) return
    setError('')
    setLoading(true)
    try {
      await loginWithGoogle()
      navigate('/profile')
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Google sign-up failed.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-ink">
          <MentoraLogo className="h-6 w-6 text-accent" />
          <span className="font-serif text-lg font-medium">Mentora</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150"
        >
          {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} /> : <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 pb-12">
        <div className="w-full max-w-[400px]">
          <Card>
            <h1 className="font-serif text-[28px] font-medium text-ink leading-tight">Create account</h1>
            <p className="text-sm text-muted mt-1 mb-6">Set up your profile and build your plan</p>

            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/25 text-danger text-sm"
              >
                {error}
              </div>
            )}

            <Button
              variant="secondary"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full mb-4"
            >
              Continue with Google
            </Button>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-line" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2.5 bg-surface text-muted">or continue with email</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                error={fieldErrors.email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: '' }))
                  if (error) setError('')
                }}
                placeholder="you@example.com"
                required
              />

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  error={fieldErrors.password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: '' }))
                    if (error) setError('')
                  }}
                  placeholder="Minimum 6 characters"
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0.5 top-[27px] w-11 h-11 flex items-center justify-center rounded-lg text-muted hover:text-ink transition-colors duration-150"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                </button>
              </div>

              <Input
                label="Confirm password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                error={fieldErrors.confirm}
                onChange={(e) => {
                  setConfirm(e.target.value)
                  if (fieldErrors.confirm) setFieldErrors(prev => ({ ...prev, confirm: '' }))
                  if (error) setError('')
                }}
                placeholder="Re-enter your password"
                required
              />

              <Button type="submit" loading={loading} className="w-full">
                {loading ? 'Creating account...' : 'Create account'}
              </Button>
            </form>

            <p className="text-center mt-5 text-muted text-sm">
              Already have an account?{' '}
              <Link to="/login" className="text-accent hover:underline font-medium">
                Log in
              </Link>
            </p>
          </Card>
        </div>
      </main>
    </div>
  )
}

export default Signup
