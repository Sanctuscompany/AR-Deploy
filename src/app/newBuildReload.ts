const KEY = 'arfurn:reloadedForNewBuild'

/** True when a screen guards unsaved work: asks the same `beforeunload` listeners the browser asks before leaving. */
function hasUnsavedWork(): boolean {
  const ask = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(ask)
  return ask.defaultPrevented
}

/**
 * After a new deployment, lazily loaded code from the old build no longer exists: reload once to get the new build.
 * Never over unsaved work (ADR-0082): then the failed import rejects as usual and the screen shows its own error.
 */
export function onPreloadError(e: Event, reload: () => void = () => window.location.reload()): void {
  if (hasUnsavedWork()) return
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 10_000) return // reloaded just now: let RouteError show
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {
    return
  }
  e.preventDefault()
  reload()
}
