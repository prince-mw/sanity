import 'server-only'
import { Resolver } from 'node:dns/promises'
import { domainToASCII } from 'node:url'
import DISPOSABLE from '@/data/disposable-email-domains.json'

// Can this address receive mail? Two checks, invisible to the visitor (Release 2, requirement 5):
//   1. the domain is not a throwaway email service (public CC0 list:
//      github.com/disposable-email-domains/disposable-email-domains; refresh the file now and then)
//   2. the domain has a mail server (MX record)
// Only a clear "no" refuses an address. If the lookup fails or is slow, the address passes:
// a real lead is worth more than a fake one kept out.

export const EMAIL_REFUSED = 'Please check your email address.'

const throwaway = new Set(DISPOSABLE as string[])
const known = new Map<string, { ok: boolean; until: number }>() // per server instance
const HOUR = 3600_000

/** mail.example.co.uk → itself, example.co.uk, co.uk */
const withParents = (domain: string) => { const p = domain.split('.'); return p.slice(0, -1).map((_, i) => p.slice(i).join('.')) }

type Answer = 'yes' | 'no' | 'unknown'

async function askMx(domain: string, servers?: string[]): Promise<Answer> {
  const r = new Resolver({ timeout: 1500, tries: 1 })
  if (servers) r.setServers(servers)
  try {
    const mx = await r.resolveMx(domain)
    // a single empty exchange ("null MX", RFC 7505) says the domain takes no mail
    return mx.some(x => x.exchange && x.exchange !== '.') ? 'yes' : 'no'
  } catch (e) {
    const code = (e as { code?: string }).code
    // ENOTFOUND: no such domain. ENODATA: the domain exists but has no mail server. Anything else is our problem, not theirs.
    if (code === 'ENOTFOUND' || code === 'ENODATA') return 'no'
    console.warn('[emailCheck] lookup failed', servers ? 'public' : 'own', code)
    return 'unknown'
  }
}

async function hasMailServer(domain: string): Promise<boolean> {
  const hit = known.get(domain)
  if (hit && hit.until > Date.now()) return hit.ok
  // The server's own DNS first; a public one if that gives no answer (only the domain is sent, never the address).
  let a = await askMx(domain)
  if (a === 'unknown') a = await askMx(domain, ['1.1.1.1', '8.8.8.8'])
  if (a === 'unknown') return true
  if (known.size > 5000) known.clear()
  known.set(domain, { ok: a === 'yes', until: Date.now() + (a === 'yes' ? 24 * HOUR : HOUR / 6) })
  return a === 'yes'
}

/** False only when the address clearly can't be reached. */
export async function emailCanReceive(email: string): Promise<boolean> {
  const m = /^[^\s@]+@([^\s@]+\.[^\s@]+)$/.exec(email.trim().toLowerCase())
  const domain = m && domainToASCII(m[1].replace(/\.$/, ''))
  if (!domain) return false
  if (withParents(domain).some(d => throwaway.has(d))) return false
  return hasMailServer(domain)
}
