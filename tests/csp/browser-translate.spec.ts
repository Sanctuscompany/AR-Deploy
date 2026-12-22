import { type Page, expect, test } from '@playwright/test'
import { glbWithLargeTexture } from '../e2e/glbFixture'
import { signInAsSuperAdmin } from '../e2e/helpers'

/**
 * What a browser's page translation does (Chrome, Edge): every text node, also one added later, is replaced by
 * <font><font>text</font></font>. React keeps pointing at the removed text nodes. Honours translate="no" as browsers do.
 */
function translateLikeChrome() {
  const skip = (n: Node) => !n.parentElement || !!n.parentElement.closest('script, style, textarea, svg, font, [translate="no"], .notranslate')
  const swap = (n: Text) => {
    if (!n.data.trim() || !n.isConnected || skip(n)) return
    const outer = document.createElement('font')
    const inner = document.createElement('font')
    inner.textContent = n.data
    outer.append(inner)
    n.replaceWith(outer)
  }
  const run = (root: Node) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const texts: Text[] = []
    while (walker.nextNode()) texts.push(walker.currentNode as Text)
    texts.forEach(swap)
  }
  run(document.body)
  new MutationObserver((changes) => {
    for (const c of changes) for (const n of c.addedNodes) if (n instanceof Text) swap(n); else run(n)
  }).observe(document.body, { childList: true, subtree: true })
}

const crash = (page: Page) => page.getByText(/Technical detail/)

for (const translated of [false, true]) {
  test(`new showcase piece: GLB upload and Build from GLB, ${translated ? 'with the page translated by the browser' : 'not translated'}`, async ({ page }) => {
    await signInAsSuperAdmin(page)
    await page.goto('/admin/editor/showcase/new')
    const glb = page.locator('input[type="file"][accept=".glb"]').first()
    await glb.waitFor({ state: 'attached' })
    const name = page.getByRole('textbox', { name: /name/i }).first()
    await name.fill('Client test sofa')
    if (translated) await page.evaluate(translateLikeChrome)

    await glb.setInputFiles({ name: 'sofa.glb', mimeType: 'model/gltf-binary', buffer: await glbWithLargeTexture() })
    const build = page.getByRole('button', { name: 'Build from GLB' }).first()
    await expect(build.or(crash(page)).first()).toBeVisible({ timeout: 45_000 })
    await expect(crash(page)).toHaveCount(0)
    await build.click()
    await expect(page.getByText('sofa-from-glb.usdz').or(crash(page)).first()).toBeVisible({ timeout: 45_000 })
    await expect(crash(page)).toHaveCount(0)
    await expect(name).toHaveValue('Client test sofa')
  })
}
