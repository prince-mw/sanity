// npx -y tsx src/lib/siteAddress.check.ts
import { siteOrigin, safePath, redirectTo } from './siteAddress'

let bad = 0
const eq = (name: string, got: unknown, want: unknown) => { const ok = got === want; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : `got ${got}, want ${want}`) }
const req = (h: Record<string, string>) => ({ headers: { get: (n: string) => h[n] ?? null }, nextUrl: { origin: 'http://localhost:3000' } })
delete process.env.NEXT_PUBLIC_SITE_URL
eq('host', siteOrigin(req({ host: 'stg.movingwalls.com' })), 'https://stg.movingwalls.com')
eq('forwarded host wins', siteOrigin(req({ host: 'localhost:3000', 'x-forwarded-host': 'www.movingwalls.com' })), 'https://www.movingwalls.com')
eq('forged host', siteOrigin(req({ host: 'evil.com' })), 'http://localhost:3000')
eq('look-alike host', siteOrigin(req({ host: 'stg.movingwalls.com.evil.com' })), 'http://localhost:3000')
eq('other subdomain', siteOrigin(req({ host: 'x.movingwalls.com' })), 'http://localhost:3000')
eq('forged forwarded host, real host', siteOrigin(req({ host: 'stg.movingwalls.com', 'x-forwarded-host': 'evil.com' })), 'https://stg.movingwalls.com')
process.env.NEXT_PUBLIC_SITE_URL = 'https://www.movingwalls.com/'
eq('setting when the host is not ours', siteOrigin(req({ host: 'localhost:3000' })), 'https://www.movingwalls.com')
eq('path', safePath('/staff/x?a=1&b=%20', '/f'), '/staff/x?a=1&b=%20')
for (const p of ['//evil.com', '/\\evil.com', 'https://evil.com', '/a\r\nSet-Cookie: x', '/\t/evil.com', '/a\\b', '', null]) eq(`refused ${JSON.stringify(p)}`, safePath(p, '/f'), '/f')
eq('redirect is a path', redirectTo('/a', 303).headers.get('location'), '/a')
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0)
