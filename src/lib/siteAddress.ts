import { NextResponse } from 'next/server'

// On Amplify the app sees its own address as http://localhost:3000, so nothing may be built
// from req.url or req.nextUrl.origin (found 1 Dec 2026: edit links opened localhost).
//   - redirects carry a path only; the browser keeps the address it is on
//   - links that leave the site (emails, CRM, share links) use the address the visitor
//     opened, and only when it is one of ours: a forged Host header must never end up
//     in an emailed sign-in link

const OURS = new Set(['www.movingwalls.com', 'movingwalls.com', 'stg.movingwalls.com'])

type Req = { headers: { get(name: string): string | null }; nextUrl: { origin: string } }

/** The site's public address, without a trailing slash. */
export function siteOrigin(req: Req): string {
  for (const h of [req.headers.get('x-forwarded-host'), req.headers.get('host')]) {
    const host = h?.split(',')[0].trim().toLowerCase()
    if (host && OURS.has(host)) return `https://${host}`
  }
  return (process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).replace(/\/+$/, '')
}

/** A path on this site, or the fallback: never another site's address ("//evil", "/\evil"). */
export const safePath = (p: string | null | undefined, fallback: string) =>
  p && /^\/(?![/\\])[^\u0000- \\]*$/.test(p) ? p : fallback

/** Redirect within the site. */
export const redirectTo = (path: string, status: 302 | 303 | 307 = 307) =>
  new NextResponse(null, { status, headers: { location: path } })
