import { accountSessionStorage } from '@/services/account-context';
import { Capacitor } from '@capacitor/core';
import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import './index.css'
import App from './App.tsx'

const showStartupError = (error: unknown) => {
  const rootElement = document.getElementById('root')
  const message = error instanceof Error ? error.message : 'Unknown startup error'
  if (!rootElement) return

  rootElement.innerHTML = `
    <div style="min-height:100vh;background:#231e22;color:#ffffff;display:grid;place-items:center;padding:24px;font-family:Inter,Arial,sans-serif;">
      <div style="max-width:460px;width:100%;border:1px solid rgba(0, 102, 255, .35);background:rgba(35, 30, 34, .82);border-radius:24px;padding:28px;box-shadow:0 24px 80px rgba(15, 13, 14, .35);">
        <div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#0066ff;font-weight:800;margin-bottom:10px;">Hallam startup guard</div>
        <h1 style="font-size:24px;line-height:1.15;margin:0 0 10px;">The app could not finish loading.</h1>
        <p style="font-size:14px;line-height:1.55;color:#e6e6e6;margin:0 0 18px;">Refresh the page once. If this remains, clear this browser site data and sign in again.</p>
        <pre style="white-space:pre-wrap;word-break:break-word;background:rgba(15, 13, 14, .28);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:12px;color:#ff4c56;font-size:12px;max-height:180px;overflow:auto;">${message.replace(/[<>&]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[char] || char))}</pre>
        <button onclick="location.reload()" style="width:100%;margin-top:18px;border:0;border-radius:14px;padding:13px 16px;background:#0066ff;color:#ffffff;font-weight:800;cursor:pointer;">Reload Hallam</button>
      </div>
    </div>
  `
}

// Register Service Worker for PWA
// The service worker only makes sense for the PWA build. Inside the Capacitor
// WebView it keeps a stale app shell alive across APK updates (the cache lives
// in the app data) and interferes with the local asset server, which is exactly
// what made the native app behave unpredictably. It is therefore disabled on
// native, and any worker registered by an older build is removed on startup.
if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        registrations.forEach((registration) => registration.unregister()),
      )
      .catch(() => {})
  } else if (Capacitor.isNativePlatform()) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        registrations.forEach((registration) => registration.unregister()),
      )
      .catch(() => {})
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('SW registered:', registration.scope)
        })
        .catch((error) => {
          console.log('SW registration failed:', error)
        })
    })
  }
}

// Defer analytics to prevent startup crashes from blocking render
const initAnalytics = async () => {
  try {
    const { analytics } = await import('./lib/analytics')
    analytics.trackPageView('App Started')
  } catch {
    // Analytics failure must never block app render
  }
}

const rootElement = document.getElementById('root')
const CHUNK_RELOAD_KEY = 'marketflow_chunk_reload_once'

const isChunkLoadError = (message: string) => (
  /failed to fetch dynamically imported module|importing a module script failed|loading chunk|chunkloaderror|valid javascript mime type|expected a javascript module script|mime type.*text\/html|text\/html.*mime type/i.test(message)
)

const reloadForFreshBuildOnce = () => {
  try {
    if (accountSessionStorage.getItem(CHUNK_RELOAD_KEY) === '1') return false
    accountSessionStorage.setItem(CHUNK_RELOAD_KEY, '1')
  } catch {
    // If sessionStorage is blocked, still try one hard refresh.
  }
  const freshUrl = `${window.location.pathname}?mf_reload=${Date.now()}${window.location.hash || ''}`
  window.location.replace(freshUrl)
  return true
}

class StartupErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Hallam Station] render error', error, errorInfo)
    if (isChunkLoadError(error.message)) {
      reloadForFreshBuildOnce()
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100vh', background: '#231e22', color: '#ffffff', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'Inter, Arial, sans-serif' }}>
          <div style={{ maxWidth: 460, width: '100%', border: '1px solid rgba(0, 102, 255, .35)', background: 'rgba(35, 30, 34, .82)', borderRadius: 24, padding: 28, boxShadow: '0 24px 80px rgba(15, 13, 14, .35)' }}>
            <div style={{ fontSize: 12, letterSpacing: '.18em', textTransform: 'uppercase', color: '#0066ff', fontWeight: 800, marginBottom: 10 }}>Hallam</div>
            <h1 style={{ fontSize: 24, lineHeight: 1.15, margin: '0 0 10px' }}>This page could not be loaded.</h1>
            <p style={{ fontSize: 14, lineHeight: 1.55, color: '#e6e6e6', margin: '0 0 18px' }}>Please reload the page. If the issue persists, sign out and sign in again.</p>
            <button onClick={() => location.reload()} style={{ width: '100%', marginTop: 18, border: 0, borderRadius: 14, padding: '13px 16px', background: '#0066ff', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}>Reload Hallam</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

if (!rootElement) {
  document.body.innerHTML = '<div style="color:#ffffff;padding:20px;text-align:center;">This page could not be loaded. Please reload the page.</div>'
} else {
  try {
    createRoot(rootElement).render(
      <StrictMode>
        <StartupErrorBoundary>
          <App />
        </StartupErrorBoundary>
      </StrictMode>,
    )
    // Initialize analytics after render to keep startup fast and safe
    initAnalytics()
  } catch (error) {
    showStartupError(error)
  }
}

window.addEventListener('error', (event) => {
  const message = String(event.message || event.error?.message || '')
  if (isChunkLoadError(message) && reloadForFreshBuildOnce()) return
  if (!document.getElementById('root')?.hasChildNodes()) {
    showStartupError(event.error || event.message)
  }
})

window.addEventListener('unhandledrejection', (event) => {
  const message = String(event.reason?.message || event.reason || '')
  if (isChunkLoadError(message) && reloadForFreshBuildOnce()) return
  if (!document.getElementById('root')?.hasChildNodes()) {
    showStartupError(event.reason)
  }
})
