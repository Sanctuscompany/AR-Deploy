import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { onPreloadError } from './newBuildReload'

const fail = () => new Event('vite:preloadError', { cancelable: true })

describe('reload after a new deployment (vite:preloadError)', () => {
  const guard = (e: Event) => e.preventDefault()
  beforeEach(() => sessionStorage.clear())
  afterEach(() => window.removeEventListener('beforeunload', guard))

  it('reloads once when nothing is unsaved', () => {
    const reload = vi.fn()
    const first = fail()
    onPreloadError(first, reload)
    expect(first.defaultPrevented).toBe(true)
    onPreloadError(fail(), reload) // again within 10 s: the error is shown instead of a reload loop
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('never reloads over unsaved work: the caller gets the error', () => {
    window.addEventListener('beforeunload', guard)
    const reload = vi.fn()
    const e = fail()
    onPreloadError(e, reload)
    expect(reload).not.toHaveBeenCalled()
    expect(e.defaultPrevented).toBe(false)
  })
})
