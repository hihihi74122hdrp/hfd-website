'use client'

import { useEffect, useState } from 'react'

export default function GateKeeper() {
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    // 1. If this tab is already unlocked, we are good to go.
    if (sessionStorage.getItem('gate_unlocked') === 'true') {
      setChecking(false)
      return
    }

    // 2. Set up BroadcastChannel to communicate with other open tabs of the same site
    const channel = new BroadcastChannel('gate_session_sync')
    let resolved = false

    channel.onmessage = (event) => {
      if (event.data === 'SESSION_VALID') {
        resolved = true
        sessionStorage.setItem('gate_unlocked', 'true')
        setChecking(false)
        channel.close()
      }
    }

    // 3. Request session state from any other open tabs
    channel.postMessage('REQUEST_SESSION')

    // 4. Wait for a reply. If no other tabs are open/respond within 150ms, assume the session ended.
    const timeout = setTimeout(() => {
      if (!resolved) {
        fetch('/api/gate/clear', { method: 'POST' }).then(() => {
          sessionStorage.removeItem('gate_unlocked')
          window.location.href = '/gate'
        })
      }
    }, 150)

    return () => {
      clearTimeout(timeout)
      channel.close()
    }
  }, [])

  // Listen for session requests from newly opened tabs and respond if we are unlocked
  useEffect(() => {
    const channel = new BroadcastChannel('gate_session_sync')

    channel.onmessage = (event) => {
      if (event.data === 'REQUEST_SESSION') {
        const isUnlocked = sessionStorage.getItem('gate_unlocked') === 'true'
        if (isUnlocked) {
          channel.postMessage('SESSION_VALID')
        }
      }
    }

    return () => {
      channel.close()
    }
  }, [])

  if (checking) {
    // Show a blank dark screen during validation to prevent flashing of secure content
    return <div style={{ position: 'fixed', inset: 0, backgroundColor: '#050505', zIndex: 9999 }} />
  }

  return null
}
