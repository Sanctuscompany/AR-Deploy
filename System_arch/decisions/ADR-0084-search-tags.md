# ADR-0084: Search tags on the public pages
- **Status:** Accepted (owner 2026-12-22: "do not modify the content, just fix the tags")
- **Date:** 2026-12-22
- **Affects:** src/lib/pageMeta.ts, src/lib/urls.ts, index.html, scripts/sitemap, src/domain/notIndexed.json, ADR-0079

## Context
The SEO audit of 2026-12-22 found one English description on 9 of 11 pages, no canonical address although several domains serve the site, no link between the Portuguese and English versions, no picture for shared links, test pieces in the sitemap, and a layout shift of up to 0.83 while collections and legal pages load.

## Decision
1. `useSeoTags` sets canonical, hreflang (pt-PT, en, x-default) and the Open Graph address, title and description on indexable platform pages. The address is always on `https://sanctus.company`, whichever domain served the page. Portuguese is the plain address, English adds `?lang=en`.
2. `index.html` carries the Portuguese title, description and share picture (`/images/share.jpg`, cropped from the built-in hero photo) for bots that do not run scripts. It has no canonical: every address gets this same file.
3. `src/domain/notIndexed.json` lists test businesses and test showcase pieces, for the app (noindex) and the sitemap. A collection with no other piece is noindex and left out too. A new, real piece is listed by itself. **Remove a slug from the file when a test piece becomes real under the same address.**
4. While a page loads, its main area is at least one screen high, so the footer does not jump.

## Consequences
- Good: visible pages are unchanged; measured on phones, layout shift 0.77 to 0.06 (sofas), 0.83 to 0.10 (empty collection), 0.65 to 0 (privacy).
- Trade-off: titles and tags other than those in `index.html` still need scripts. Pre-rendering and real 404 answers remain open.
- Trade-off: until real pieces exist, only the home page, the application form and the legal pages are offered to search.

## Alternatives rejected
- Static canonical in `index.html`: it would name the home page as the address of every page.
- Unpublishing the test pieces: changes the website's content.
