import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ShieldAlert } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

/**
 * Centralized error boundary. Catches render-time exceptions anywhere in
 * the component tree (a malformed report shape, a bad citation index, etc.)
 * and shows a recoverable fallback instead of a blank white screen.
 *
 * This is distinct from the toast system: toasts handle expected,
 * recoverable failures (bad file upload, parsing failure). This boundary
 * is the last line of defense for *unexpected* rendering failures.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // In production this would forward to an observability sink
    // (per the brief's "observability: per-stage latency and cost").
    console.error('ClaimSight render error:', error, info.componentStack)
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[50vh] items-center justify-center p-8">
          <div className="max-w-md rounded-lg border border-rust/30 bg-rust-light p-6 text-center shadow-card">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-rust text-white">
              <ShieldAlert className="h-5 w-5" strokeWidth={2} />
            </span>
            <p className="mt-3 font-mono text-xs uppercase tracking-wider text-rust">Something went wrong</p>
            <h2 className="mt-1 font-display text-lg font-semibold text-ink">
              This view hit an unexpected error
            </h2>
            <p className="mt-2 text-sm text-slate">
              {this.state.error?.message || 'An unknown rendering error occurred.'} Your claim data hasn&apos;t been
              lost — you can return to the dashboard and try again.
            </p>
            <button
              onClick={this.handleReset}
              className="mt-4 rounded-md bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink/90 focus:outline-none focus:ring-2 focus:ring-case focus:ring-offset-2"
            >
              Back to dashboard
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
