'use client'

import { useState } from 'react'
import './gate.css'

export default function GateClient() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/gate/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      if (res.ok) {
        // Mark session as unlocked locally
        sessionStorage.setItem('gate_unlocked', 'true')
        // Cookie has been set server-side — do a full navigation so the
        // middleware sees it on the next request.
        window.location.href = '/'
      } else {
        setError('Incorrect password')
        setLoading(false)
      }
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <main className="gate-main">
      {/* Background layers */}
      <div className="gate-bg-gradient" />
      <div className="gate-bg-noise" />

      {/* Centered card */}
      <div className="gate-card-wrapper">
        <div className="gate-card">
          {/* Decorative top accent line */}
          <div className="gate-accent-bar" />

          <div className="gate-card-content">
            {/* Shield / lock icon (inline SVG — no external resources) */}
            <div className="gate-icon-wrapper">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                <circle cx="12" cy="16.5" r="1.5" />
              </svg>
            </div>

            <h1 className="gate-title">Restricted Access</h1>
            <p className="gate-subtitle">Enter the site password to continue</p>

            <form onSubmit={handleSubmit} className="gate-form">
              <div className="gate-input-group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Password"
                  className={`gate-input ${error ? 'gate-input-error' : ''}`}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  disabled={loading}
                  id="gate-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="gate-toggle-visibility"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    /* Eye-off icon */
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    /* Eye icon */
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              {error && (
                <p className="gate-error">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading || !password}
                className="gate-submit"
                id="gate-submit-button"
              >
                {loading ? (
                  <span className="gate-spinner" />
                ) : (
                  <>
                    Enter
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="gate-arrow">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  )
}
