// Origin allowlist for /api/nino. Browsers always send `Origin` on a cross- or same-origin POST
// from fetch, so a missing or unknown Origin means the request did not come from the site.
// This is not authentication (non-browser clients can forge the header); it keeps other sites
// from embedding the endpoint. Rate limiting and the provider spend limit cover the rest.

// Same hostnames the site is served from (see DEFAULT_HOSTNAMES in src/lib/lead/turnstile.ts).
const PRODUCTION_ORIGINS = [
  'https://www.somossena.com',
  'https://somossena.com',
  'https://recupera.somossena.com',
  'https://agente.somossena.com',
]
const LOCALHOST = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/

function fromEnv(): string[] {
  const extra = (process.env.NINO_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean)
  // Vercel system variables: the URL of this deployment and of its branch alias. Only present on
  // Vercel, and they always point at this project's own deployments.
  const vercel = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .filter((h): h is string => Boolean(h))
    .map((h) => `https://${h}`)
  return [...extra, ...vercel]
}

export function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false
  const o = origin.trim().toLowerCase()
  if (PRODUCTION_ORIGINS.includes(o)) return true
  if (fromEnv().some((allowed) => allowed.toLowerCase() === o)) return true
  if (process.env.NODE_ENV === 'development' && LOCALHOST.test(o)) return true
  return false
}
