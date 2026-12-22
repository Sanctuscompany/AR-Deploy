# ADR-0083: The app survives browser translation
- **Status:** Accepted (owner asked for the fix 2026-12-22)
- **Date:** 2026-12-22
- **Affects:** src/components/ui/Button.tsx, src/app/foreignDomGuard.ts, src/main.tsx, ADR-0074 (page crashes)

## Context
`/admin/editor/showcase/new` crashed with `NotFoundError: Failed to execute 'insertBefore' on 'Node'`. Browser translation (Chrome, Edge) replaces the text nodes React rendered with `<font>` elements. Choosing a GLB swaps the upload icon for a spinner placed before a bare text node; that node is no longer in the page, so React throws, the error screen replaces the editor and the unsaved product is lost. Reproduced with simulated translation; without translation the same steps pass. Portuguese is the default language (ADR-0079), so browsers set to another language offer to translate.

## Decision
1. Text labels in `Button`, `ButtonLink` and the 3D upload control sit in their own `<span>`. React then never needs the bare text node as an anchor, and the label keeps updating when translated.
2. `installForeignDomGuard()` runs before the app renders. Only when a node was already moved by something else, `removeChild` is skipped and `insertBefore` adds at the end, with a console warning. All other calls are unchanged.
3. `tests/csp/browser-translate.spec.ts` runs the upload and "Build from GLB" with and without translation.

## Consequences
- Good: a translated page no longer crashes or loses a form; visitors can still translate the public pages.
- Trade-off: where bare text changes outside those components, a translated page can show an old text until the page reloads. New code: put text that follows a changing icon in its own element.
- Trade-off: the guard changes two browser methods for the whole page.

## Alternatives rejected
- `translate="no"` on the dashboards: takes translation away from people who use it, and extensions ignore it.
- Only the spans: other places with bare text could still take the whole page down.
