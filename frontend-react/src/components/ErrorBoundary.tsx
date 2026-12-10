import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  label?: string
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    console.error(`[Connect360] crash in ${this.props.label ?? 'page'}:`, error, info.componentStack)
  }

  reset = () => {
    this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="card">
        <h2>This tab hit a problem</h2>
        <p className="muted">
          {this.props.label ?? 'This page'} couldn't render — the rest of Connect360 is unaffected. Open the
          browser console for details, and try again below.
        </p>
        <p className="reason">{this.state.error.message}</p>
        <button className="btn btn-secondary" style={{ marginTop: 10 }} onClick={this.reset}>
          Try again
        </button>
      </div>
    )
  }
}
