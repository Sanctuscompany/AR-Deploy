import { useEffect } from 'react'
import notIndexed from '@/domain/notIndexed.json'
import { useI18n } from '@/i18n/LanguageProvider'
import { canonicalUrl } from './urls'

/**
 * Client-side head tags for crawlers that run JavaScript. The app has no server of its own (ADR-0015), so link-preview
 * bots that do not run scripts still read the static tags in index.html.
 */

const DESCRIPTION_MAX = 160

/** Plain text for a `<meta name="description">`: whitespace collapsed, cut at a word boundary with an ellipsis. */
export function metaSnippet(text: string | undefined): string {
  const flat = (text ?? '').replace(/\s+/g, ' ').trim()
  if (flat.length <= DESCRIPTION_MAX) return flat
  const cut = flat.slice(0, DESCRIPTION_MAX - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > DESCRIPTION_MAX / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.-]+$/, '')}…`
}

/** Sets <meta name="description"> while the page is shown and restores the previous text afterwards. */
export function useMetaDescription(text: string) {
  useEffect(() => {
    if (!text) return
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const created = !meta
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    const prev = meta.content
    meta.content = text
    return () => {
      if (created) meta.remove()
      else meta.content = prev
    }
  }, [text])
}

/**
 * Adds <meta name="robots" content="noindex"> while `active`. The static host answers 200 for any address, so a missing
 * or unpublished page cannot say 404 to a crawler; this tells the ones that run scripts not to index it.
 */
export function useNoIndex(active = true) {
  useEffect(() => {
    if (!active) return
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [active])
}

function setTag<K extends 'meta' | 'link'>(kind: K, find: string, set: Record<string, string>): () => void {
  const found = document.head.querySelector<HTMLElement>(`${kind}${find}`)
  const el = found ?? document.head.appendChild(document.createElement(kind))
  const before = Object.keys(set).map((k) => [k, el.getAttribute(k)] as const)
  for (const [k, v] of Object.entries(set)) el.setAttribute(k, v)
  return () => {
    if (!found) return el.remove()
    for (const [k, v] of before) if (v === null) el.removeAttribute(k); else el.setAttribute(k, v)
  }
}

/**
 * What search engines and link previews read about an indexable platform page (ADR-0084): its one address (canonical), its
 * Portuguese and English versions (hreflang), and the title and description of a shared link. `path` undefined = a page
 * that has no address of its own to list (not found, hidden from search, a business subdomain): nothing is added.
 */
export function useSeoTags({ path, title, description }: { path: string | undefined; title: string; description: string }) {
  const { lang } = useI18n()
  useEffect(() => {
    if (!path) return
    const url = canonicalUrl(path, lang)
    const undo = [
      setTag('link', '[rel="canonical"]', { rel: 'canonical', href: url }),
      setTag('link', '[hreflang="pt-PT"]', { rel: 'alternate', hreflang: 'pt-PT', href: canonicalUrl(path) }),
      setTag('link', '[hreflang="en"]', { rel: 'alternate', hreflang: 'en', href: canonicalUrl(path, 'en') }),
      setTag('link', '[hreflang="x-default"]', { rel: 'alternate', hreflang: 'x-default', href: canonicalUrl(path) }),
      setTag('meta', '[property="og:url"]', { property: 'og:url', content: url }),
      ...(title ? [setTag('meta', '[property="og:title"]', { property: 'og:title', content: title })] : []),
      ...(description ? [setTag('meta', '[property="og:description"]', { property: 'og:description', content: description })] : []),
    ]
    return () => undo.reverse().forEach((f) => f())
  }, [path, title, description, lang])
}

/** Test pieces of the platform's own showcase: they stay online but are kept out of search and the sitemap (ADR-0084). */
export const isHiddenShowcasePiece = (slug: string): boolean => notIndexed.showcase.includes(slug)
