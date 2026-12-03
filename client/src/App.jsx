import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import AppRouter from './router'

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <div aria-live="polite">
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: 'rgb(var(--bg-surface))',
                  color: 'rgb(var(--text-ink))',
                  border: '1px solid rgb(var(--border-line))',
                  boxShadow: '0 8px 24px -4px rgb(0 0 0 / 0.12)',
                  fontSize: '14px'
                }
              }}
            />
          </div>
          <AppRouter />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
