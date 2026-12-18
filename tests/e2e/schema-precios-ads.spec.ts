import { test, expect } from '@playwright/test'

// Los precios del schema deben coincidir con los publicados en pantalla
// (02_Producto/planes_y_precios.md del brain: Plataforma desde USD 39; Ópera USD 50 y USD 300).

async function graph(page: import('@playwright/test').Page, path: string) {
  await page.goto(path)
  const raws = await page.locator('script[type="application/ld+json"]').allTextContents()
  return raws.flatMap((raw) => {
    const json = JSON.parse(raw) as { '@graph'?: Array<Record<string, unknown>> }
    return json['@graph'] ?? []
  })
}

test('/plataforma declara el precio desde USD 39 y sameAs en el schema', async ({ page }) => {
  const app = (await graph(page, '/plataforma')).find((n) => n['@type'] === 'SoftwareApplication')
  expect(app?.offers).toMatchObject({ '@type': 'AggregateOffer', priceCurrency: 'USD', lowPrice: '39' })
  expect(app?.sameAs).toContain('https://www.linkedin.com/company/sena-latam/')
})

test('/opera declara las ofertas de USD 50 y USD 300 en el schema', async ({ page }) => {
  const service = (await graph(page, '/opera')).find((n) => n['@type'] === 'Service')
  const offers = service?.offers as Array<{ price: string; priceCurrency: string }>
  expect(offers.map((o) => o.price)).toEqual(['50', '300'])
  expect(offers.every((o) => o.priceCurrency === 'USD')).toBe(true)
})
