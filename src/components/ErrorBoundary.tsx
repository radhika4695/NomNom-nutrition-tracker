import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
  info?: ErrorInfo
}

/**
 * Catches render-time errors anywhere in the tree and shows a helpful message
 * instead of a blank white screen. Includes a reload button and hard-refresh
 * shortcuts for macOS and Windows/Linux.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ info })
    // eslint-disable-next-line no-console
    console.error('NomNom render error:', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    const { error, info } = this.state
    return (
      <div
        style={{
          fontFamily: 'system-ui, Segoe UI, Roboto, sans-serif',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          textAlign: 'center',
          color: '#52525b',
          background: '#fafafa',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ fontSize: 22, fontWeight: 600, color: '#b91c1c', marginBottom: 8 }}>
          Something went wrong
        </div>
        <p style={{ fontSize: 14, margin: '0 0 6px', maxWidth: 420, lineHeight: 1.6 }}>
          NomNom hit an error while rendering. Try reloading — and if it returns, a
          hard-refresh usually fixes stale dev-server assets:
        </p>
        <p style={{ fontSize: 13, margin: '0 0 18px', color: '#71717a' }}>
          <strong>macOS:</strong> ⌘ + Shift + R &nbsp;·&nbsp;{' '}
          <strong>Windows / Linux:</strong> Ctrl + Shift + R (or Ctrl + F5)
        </p>
        <button
          onClick={() => window.location.reload()}
          style={{
            fontSize: 14,
            fontWeight: 500,
            color: '#fff',
            background: '#16a34a',
            border: 'none',
            borderRadius: 8,
            padding: '8px 16px',
            cursor: 'pointer',
            marginBottom: 18,
          }}
        >
          Reload
        </button>
        {error && (
          <details
            style={{
              fontSize: 12,
              textAlign: 'left',
              maxWidth: 560,
              width: '100%',
              background: '#fff',
              border: '1px solid #e4e4e7',
              borderRadius: 8,
              padding: '10px 12px',
              color: '#52525b',
            }}
          >
            <summary style={{ cursor: 'pointer', fontWeight: 500 }}>{error.message}</summary>
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', marginTop: 8 }}>
              {error.stack}
              {info?.componentStack}
            </pre>
          </details>
        )}
      </div>
    )
  }
}