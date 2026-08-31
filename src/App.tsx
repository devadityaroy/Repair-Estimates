import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ThemeProvider } from '@/context/ThemeContext'
import { ToastProvider } from '@/context/ToastContext'
import { ClaimsProvider } from '@/context/ClaimsContext'
import { ToastContainer } from '@/components/Toast/ToastContainer'
import { TriageDashboard } from '@/components/TriageDashboard/TriageDashboard'

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <ClaimsProvider>
            <TriageDashboard />
            <ToastContainer />
          </ClaimsProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
