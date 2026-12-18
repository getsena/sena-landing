import { test, expect } from '@playwright/test'

// Cifras y claims sin fuente retirados (decisiones del brain 2026-10-08 y 2026-10-09):
// ni "+85%" de recuperación, ni "15 países", ni "40+ años" en las páginas públicas.
const PAGINAS = ['/recupera', '/industrias/maquinarias', '/industrias/tech-beauty']

for (const ruta of PAGINAS) {
  test(`${ruta} no publica claims sin fuente`, async ({ page }) => {
    await page.goto(ruta)
    const html = await page.content()
    expect(html).not.toMatch(/\+85\s?%/)
    expect(html).not.toMatch(/15 países/i)
    expect(html).not.toMatch(/40\+? años/i)
  })
}
