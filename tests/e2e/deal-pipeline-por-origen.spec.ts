import { NextRequest } from 'next/server'
import { test, expect } from '@playwright/test'

import { POST as postAnalyzer } from '@/app/api/lead-analyzer/route'
import { POST as postLead } from '@/app/api/lead/route'
import {
  OWNER_FRANCISCO,
  OWNER_LORETO,
  PIPELINE_RECUPERO,
  STAGE_RECUPERO_INTERESADOS,
  createDeal,
  dealPlacementFor,
} from '@/lib/lead/hubspot'

type Call = { method: string; url: string; body: unknown }

// Simula HubSpot: registra cada llamada. `openDeals` es lo que devuelve la búsqueda de negocios abiertos.
function mockHubspot(opts: { openDeals?: number } = {}) {
  const calls: Call[] = []
  const original = globalThis.fetch
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET'
    const body = init.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, url, body })
    const json = (status: number, data: unknown) =>
      new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
    if (url.includes('/contacts/search')) return json(200, { total: 0, results: [] })
    if (url.includes('/deals/search')) return json(200, { total: opts.openDeals ?? 0, results: [] })
    if (method === 'POST' && url.endsWith('/crm/v3/objects/contacts')) return json(201, { id: '77' })
    if (method === 'POST' && url.endsWith('/crm/v3/objects/deals')) return json(201, { id: '88' })
    return json(200, {})
  }) as typeof fetch
  return { calls, restore: () => (globalThis.fetch = original) }
}

const dealProps = (calls: Call[]) =>
  (
    calls.find((c) => c.method === 'POST' && c.url.endsWith('/crm/v3/objects/deals'))?.body as {
      properties: Record<string, string>
    }
  ).properties

const req = (path: string, payload: object) =>
  new NextRequest(`http://localhost${path}`, { method: 'POST', body: JSON.stringify(payload) })

const lead = {
  nombre: 'Ana',
  apellido: 'Pérez',
  empresa: 'Acme',
  email: 'ana@acme.cl',
  telefono: '+56911111111',
  facturas_pendientes: '10-50',
  alguien_cobrando: 'No',
}

test.beforeEach(() => {
  process.env.HUBSPOT_ACCESS_TOKEN = 'test-token'
  delete process.env.META_PIXEL_ID
  delete process.env.META_CAPI_TOKEN
})

test.describe('dónde nace el negocio según origen y producto', () => {
  test('Ads + Recupera: Pipe Recupero, etapa R01 y Loreto', () => {
    expect(dealPlacementFor('Ads', 'Recupera')).toEqual({
      pipeline: PIPELINE_RECUPERO,
      dealstage: STAGE_RECUPERO_INTERESADOS,
    })
    expect(PIPELINE_RECUPERO).toBe('714482519')
    expect(STAGE_RECUPERO_INTERESADOS).toBe('1043058723')
  })

  test('Ads + otro producto sigue en el pipeline de entrada', () => {
    for (const producto of ['Plataforma', 'Opera'] as const) {
      expect(dealPlacementFor('Ads', producto)).toEqual({
        pipeline: 'default',
        dealstage: 'appointmentscheduled',
      })
    }
  })

  test('Orgánico + Recupera no cambia: pipeline de entrada', () => {
    expect(dealPlacementFor('Orgánico', 'Recupera')).toEqual({
      pipeline: 'default',
      dealstage: 'appointmentscheduled',
    })
  })
})

test.describe('createDeal usa el destino que se le indica', () => {
  const DEAL = { dealname: 'Recupera — Acme', description: 'x' }

  test('con destino explícito crea el negocio en ese pipeline y etapa', async () => {
    const m = mockHubspot()
    try {
      await createDeal('t', 'c-1', DEAL, false, OWNER_LORETO, dealPlacementFor('Ads', 'Recupera'))
      const p = dealProps(m.calls)
      expect(p.pipeline).toBe('714482519')
      expect(p.dealstage).toBe('1043058723')
      expect(p.hubspot_owner_id).toBe(OWNER_LORETO)
    } finally {
      m.restore()
    }
  })

  test('sin destino explícito sigue entrando por Inb Plataforma', async () => {
    const m = mockHubspot()
    try {
      await createDeal('t', 'c-1', DEAL)
      const p = dealProps(m.calls)
      expect(p.pipeline).toBe('default')
      expect(p.dealstage).toBe('appointmentscheduled')
      expect(p.hubspot_owner_id).toBe(OWNER_FRANCISCO)
    } finally {
      m.restore()
    }
  })

  test('la búsqueda de duplicados ignora negocios cerrados de cualquier pipeline', async () => {
    const m = mockHubspot()
    try {
      await createDeal('t', 'c-1', DEAL, true)
      const search = m.calls.find((c) => c.url.includes('/deals/search'))
      const filters = (search?.body as { filterGroups: { filters: Record<string, string>[] }[] })
        .filterGroups[0].filters
      expect(filters).toContainEqual({ propertyName: 'hs_is_closed', operator: 'EQ', value: 'false' })
      // las etapas cerradas de Pipe Recupero (R10, R16...) no se llaman closedwon/closedlost
      expect(filters.some((f) => f.value === 'closedwon' || f.value === 'closedlost')).toBe(false)
    } finally {
      m.restore()
    }
  })
})

test.describe('/api/lead: ruteo de punta a punta', () => {
  test('lead de Recupera con gclid nace en Pipe Recupero R01 con Loreto, contacto y negocio', async () => {
    const m = mockHubspot()
    try {
      const res = await postLead(req('/api/lead', { ...lead, producto: 'Recupera', gclid: 'g1' }))
      expect(res.status).toBe(200)
      const p = dealProps(m.calls)
      expect(p.pipeline).toBe('714482519')
      expect(p.dealstage).toBe('1043058723')
      expect(p.hubspot_owner_id).toBe(OWNER_LORETO)
      const contact = m.calls.find((c) => c.method === 'POST' && c.url.endsWith('/crm/v3/objects/contacts'))
      expect((contact?.body as { properties: Record<string, string> }).properties.hubspot_owner_id).toBe(
        OWNER_LORETO
      )
    } finally {
      m.restore()
    }
  })

  test('lead de Recupera orgánico queda como hoy: Inb Plataforma con Francisco', async () => {
    const m = mockHubspot()
    try {
      await postLead(req('/api/lead', { ...lead, producto: 'Recupera' }))
      const p = dealProps(m.calls)
      expect(p.pipeline).toBe('default')
      expect(p.dealstage).toBe('appointmentscheduled')
      expect(p.hubspot_owner_id).toBe(OWNER_FRANCISCO)
    } finally {
      m.restore()
    }
  })

  test('lead de Plataforma con gclid no se manda a Recupero: Loreto en Inb Plataforma', async () => {
    const m = mockHubspot()
    try {
      await postLead(req('/api/lead', { ...lead, producto: 'Plataforma', gclid: 'g1' }))
      const p = dealProps(m.calls)
      expect(p.pipeline).toBe('default')
      expect(p.hubspot_owner_id).toBe(OWNER_LORETO)
    } finally {
      m.restore()
    }
  })

  test('el Analizador de Cartera (siempre Plataforma) no cambia de pipeline', async () => {
    const m = mockHubspot()
    try {
      await postAnalyzer(
        req('/api/lead-analyzer', {
          nombre: 'Ana',
          empresa: 'Acme',
          email: 'ana@acme.cl',
          cartera_total_riesgo_clp: 5_000_000,
          cartera_recuperable_clp: 3_000_000,
          cartera_bucket_critico: 2,
          facturacion_mensual_rango: '10M-50M',
          industria: 'Retail',
          gclid: 'g1',
        })
      )
      expect(dealProps(m.calls).pipeline).toBe('default')
    } finally {
      m.restore()
    }
  })
})
