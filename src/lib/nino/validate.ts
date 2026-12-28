// Validation for the public chat endpoint (/api/nino). The endpoint has no authentication, so
// nothing in the body is trusted: the conversation is bounded in shape, count and length, and
// the lead state is reduced to values from fixed lists before anything is sent upstream.

import type { Validated } from '@/lib/lead/validate'

export const MAX_BODY_BYTES = 32_000
// Must match MAX_HISTORY and MAX_CONTENT_CHARS in public/nino/landing.js (asserted by a test).
export const MAX_MESSAGES = 12
export const MAX_CONTENT_CHARS = 500

// Allowed lead-state values: exactly the ones the widget can produce (public/nino/landing.js).
// The state is appended to the system prompt, so free text from the client must never reach it.
const INDUSTRIAS = [
  'Telecomunicaciones',
  'Belleza y Cosmética',
  'Maquinaria',
  'Servicios Básicos',
  'Autopistas',
  'Family Office',
  'SaaS / Suscripciones',
  'Inmobiliaria',
] as const
const VOLUMENES = ['menos_50', '50_500', 'mas_500'] as const
const DOLORES = [
  'sin_visibilidad',
  'olvido_seguimientos',
  'mucha_mora',
  'todo_manual',
  'automatizar',
  'mejorar_recuperacion',
] as const
const PLANES = ['Starter', 'Growth', 'Enterprise'] as const
const PHASES = ['greeting', 'discovery', 'qualifying', 'closing', 'closed'] as const
const MAX_SCORE = 100

export type ChatMessage = { role: 'user' | 'assistant'; content: string }
export type LeadState = {
  industria?: (typeof INDUSTRIAS)[number]
  volumen?: (typeof VOLUMENES)[number]
  dolor?: (typeof DOLORES)[number]
  score?: number
  plan_sugerido?: (typeof PLANES)[number]
  phase?: (typeof PHASES)[number]
  datos_capturados?: boolean
}
export type ChatRequest = { messages: ChatMessage[]; state?: LeadState }

const fail = (status = 400): { ok: false; status: number; error: string } => ({
  ok: false,
  status,
  error: 'invalid_request',
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function oneOf<T extends string>(list: readonly T[], value: unknown): T | undefined {
  return typeof value === 'string' && (list as readonly string[]).includes(value) ? (value as T) : undefined
}

// Reads the body as text and enforces the limit in UTF-8 bytes, both on the declared
// Content-Length and on the actual payload.
export async function readChatBody(req: Request): Promise<Validated<unknown>> {
  const declared = Number(req.headers.get('content-length') ?? 0)
  if (declared > MAX_BODY_BYTES) return fail(413)
  const raw = await req.text()
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return fail(413)
  try {
    return { ok: true, value: JSON.parse(raw) }
  } catch {
    return fail()
  }
}

function validateMessage(value: unknown): ChatMessage | undefined {
  if (!isRecord(value)) return undefined
  const { role, content } = value
  if (role !== 'user' && role !== 'assistant') return undefined
  if (typeof content !== 'string') return undefined
  if (content.trim().length === 0 || content.length > MAX_CONTENT_CHARS) return undefined
  return { role, content }
}

// Keeps only known keys whose value is in its allowlist; anything else is dropped silently so
// a stale or odd widget state never blocks the chat.
export function sanitizeState(value: unknown): LeadState | undefined {
  if (!isRecord(value)) return undefined
  const state: LeadState = {}
  const industria = oneOf(INDUSTRIAS, value.industria)
  if (industria) state.industria = industria
  const volumen = oneOf(VOLUMENES, value.volumen)
  if (volumen) state.volumen = volumen
  const dolor = oneOf(DOLORES, value.dolor)
  if (dolor) state.dolor = dolor
  const plan = oneOf(PLANES, value.plan_sugerido)
  if (plan) state.plan_sugerido = plan
  const phase = oneOf(PHASES, value.phase)
  if (phase) state.phase = phase
  const { score, datos_capturados } = value
  if (typeof score === 'number' && Number.isInteger(score) && score >= 0 && score <= MAX_SCORE) {
    state.score = score
  }
  if (typeof datos_capturados === 'boolean') state.datos_capturados = datos_capturados
  return Object.keys(state).length > 0 ? state : undefined
}

export function validateChatRequest(raw: unknown): Validated<ChatRequest> {
  if (!isRecord(raw)) return fail()
  const { messages } = raw
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > MAX_MESSAGES) return fail()

  const parsed: ChatMessage[] = []
  for (const m of messages) {
    const msg = validateMessage(m)
    if (!msg) return fail()
    parsed.push(msg)
  }
  if (parsed[0].role !== 'user' || parsed[parsed.length - 1].role !== 'user') return fail()

  return { ok: true, value: { messages: parsed, state: sanitizeState(raw.state) } }
}
