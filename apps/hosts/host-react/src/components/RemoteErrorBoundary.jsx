import React from 'react'

export class RemoteErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          <div className="font-semibold">Gagal memuat remote module</div>
          <p className="mt-1 text-xs">
            Pastikan <code>remote-react</code> berjalan di{' '}
            <code>http://localhost:5174</code> (<code>npm run dev:remote-react</code>).
          </p>
          <pre className="mt-2 overflow-auto rounded bg-white/80 p-2 text-xs">
            {this.state.error.message}
          </pre>
        </div>
      )
    }

    return this.props.children
  }
}
