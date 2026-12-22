import { type Page, expect, test } from '@playwright/test'
import { glbWithLargeTexture } from '../e2e/glbFixture'
import { signInAsSuperAdmin } from '../e2e/helpers'

// The 3D tools on a production build served with the enforced CSP from vercel.json (ADR-0082). The dev server used by
// tests/e2e sends no CSP, so it could not notice that the policy blocked the USDZ builder and the GLB optimizer.

const nameField = (page: Page) => page.getByRole('textbox', { name: /name/i }).first()
const glbInput = (page: Page) => page.locator('input[type="file"][accept=".glb"]').first()

/** A new product with a typed name; returns what must stay empty: page loads, leave-page dialogs and CSP errors. */
async function startProduct(page: Page) {
  const seen = { loads: 0, dialogs: 0, blocked: [] as string[] }
  await signInAsSuperAdmin(page)
  await page.goto('/admin/products/new')
  await nameField(page).fill('Client test sofa')
  page.on('load', () => seen.loads++)
  page.on('dialog', (d) => {
    seen.dialogs++
    void d.accept()
  })
  page.on('console', (m) => {
    if (m.type() === 'error' && /Content Security Policy|EvalError/.test(m.text())) seen.blocked.push(m.text())
  })
  return seen
}

test('the server under test sends the enforced policy', async ({ page }) => {
  const res = await page.goto('/demo')
  const csp = res?.headers()['content-security-policy'] ?? ''
  expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval'")
  expect(csp).not.toContain("'unsafe-eval'")
})

test('a GLB is optimized and Build from GLB makes the USDZ, with the form kept', async ({ page }) => {
  const seen = await startProduct(page)
  await glbInput(page).setInputFiles({ name: 'sofa.glb', mimeType: 'model/gltf-binary', buffer: await glbWithLargeTexture() })
  await expect(page.getByText('Optimized for faster loading', { exact: false })).toBeVisible({ timeout: 45_000 })
  await page.getByRole('button', { name: 'Build from GLB' }).first().click()
  await expect(page.getByText('sofa-from-glb.usdz')).toBeVisible({ timeout: 45_000 })
  await expect(nameField(page)).toHaveValue('Client test sofa')
  expect(seen).toEqual({ loads: 0, dialogs: 0, blocked: [] })
})

test('a model exported in millimetres is caught before the upload', async ({ page }) => {
  await startProduct(page)
  await glbInput(page).setInputFiles({ name: 'sofa-mm.glb', mimeType: 'model/gltf-binary', buffer: await glbWithLargeTexture(1000) })
  await expect(page.getByText('It looks like it was made in millimetres.')).toBeVisible({ timeout: 45_000 })
})

test('when the converter cannot load, the page does not reload and nothing typed is lost', async ({ page }) => {
  const seen = await startProduct(page)
  await page.route(/\/assets\/usdzFromGlb-/, (route) => route.abort())
  await glbInput(page).setInputFiles({ name: 'sofa.glb', mimeType: 'model/gltf-binary', buffer: await glbWithLargeTexture() })
  await page.getByRole('button', { name: 'Build from GLB' }).first().click({ timeout: 45_000 })
  await expect(page.getByText(/converter could not load/i)).toBeVisible()
  await expect(nameField(page)).toHaveValue('Client test sofa')
  await expect(page.getByText('sofa.glb', { exact: true })).toBeVisible()
  expect(seen).toMatchObject({ loads: 0, dialogs: 0 })
})
