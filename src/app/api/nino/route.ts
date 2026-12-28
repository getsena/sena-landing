// Server-side proxy for the landing chat widget (public/nino/landing.js).
// The browser only talks to this route; the provider API key stays in a server environment
// variable and the model, token limit and system prompt are fixed here.

import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

import { clientIp } from '@/lib/lead/turnstile'
import { isAllowedOrigin } from '@/lib/nino/origin'
import { checkRateLimit } from '@/lib/nino/rateLimit'
import { SYSTEM_PROMPT } from '@/lib/nino/systemPrompt'
import { readChatBody, validateChatRequest, type LeadState } from '@/lib/nino/validate'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MODEL = 'claude-haiku-5-5'
const MAX_TOKENS = 350
const UPSTREAM_TIMEOUT_MS = 20_000

const noStore = { 'Cache-Control': 'no-store' }

function error(code: string, status: number, headers: Record<string, string> = {}): NextResponse {
  return NextResponse.json({ error: code }, { status, headers: { ...noStore, ...headers } })
}

function systemPromptFor(state: LeadState | undefined): string {
  if (!state) return SYSTEM_PROMPT
  return `${SYSTEM_PROMPT}\n\nESTADO ACTUAL DEL LEAD (no mencionar al usuario):\n${JSON.stringify(state)}`
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isAllowedOrigin(req.headers.get('origin'))) return error('forbidden', 403)

  const apiKey = process.env.NINO_API_KEY
  if (!apiKey) return error('chat_unavailable', 503)

  // Same source of the client IP as the lead routes (x-real-ip, set by the hosting proxy).
  // Requests without it share one bucket.
  const limit = checkRateLimit(clientIp(req.headers) ?? 'unknown')
  if (!limit.ok) return error('rate_limited', 429, { 'Retry-After': String(limit.retryAfterSeconds) })

  const parsed = await readChatBody(req)
  if (!parsed.ok) return error(parsed.error, parsed.status)
  const validated = validateChatRequest(parsed.value)
  if (!validated.ok) return error(validated.error, validated.status)

  // A new client per request keeps the key out of module state; construction is cheap.
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: UPSTREAM_TIMEOUT_MS })

  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      // Short chat replies: thinking would consume most of the small token budget.
      thinking: { type: 'disabled' },
      system: systemPromptFor(validated.value.state),
      messages: validated.value.messages,
    })

    // A refusal has no usable reply: let the widget fall back to its local answers.
    // `max_tokens` still returns the (possibly cut) text.
    if (message.stop_reason === 'refusal') {
      console.error('[nino] upstream refusal')
      return error('chat_unavailable', 502)
    }

    const text = message.content
      .flatMap((block) => (block.type === 'text' ? [block.text] : []))
      .join('')
      .trim()
    if (!text) {
      console.error('[nino] empty upstream reply', { stop_reason: message.stop_reason })
      return error('chat_unavailable', 502)
    }
    return NextResponse.json({ text }, { headers: noStore })
  } catch (err) {
    // Log only the status and type; never the request payload or the upstream body.
    if (err instanceof Anthropic.APIError) {
      console.error('[nino] upstream error', { status: err.status, type: err.name })
    } else {
      console.error('[nino] upstream request failed', { type: err instanceof Error ? err.name : 'unknown' })
    }
    return error('chat_unavailable', 502)
  }
}
