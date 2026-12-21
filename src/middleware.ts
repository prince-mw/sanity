import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { legacyLanguageRedirect } from '@/lib/legacyLanguageUrls'

interface RedirectRule {
  source: string
  destination: string
  permanent: boolean
}

// In-memory cache for redirects
let redirectCache: RedirectRule[] | null = null
let cacheTimestamp = 0
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes — redirects rarely change; a shorter TTL just multiplies Sanity calls across serverless instances

async function fetchRedirects(): Promise<RedirectRule[]> {
  const now = Date.now()
  if (redirectCache && now - cacheTimestamp < CACHE_TTL) {
    return redirectCache
  }

  try {
    const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'u10im6di'
    const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
    const query = encodeURIComponent(
      `*[_type == "redirectSettings" && _id == "redirectSettings"][0]{"redirects": redirects[isActive == true]{source, destination, permanent}}`
    )
    const url = `https://${projectId}.api.sanity.io/v2024-01-01/data/query/${dataset}?query=${query}`

    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
    })
    if (!res.ok) {
      console.error('Failed to fetch redirects:', res.status)
      return redirectCache || []
    }

    const data = await res.json()
    redirectCache = data?.result?.redirects || []
    cacheTimestamp = now
    return redirectCache!
  } catch (error) {
    console.error('Error fetching redirects:', error)
    return redirectCache || []
  }
}

// Build a redirect URL string using native URL (avoids NextURL trailing-slash bugs)
function buildRedirectUrl(request: NextRequest, pathname: string): string {
  const url = new URL(request.url)
  url.pathname = pathname
  return url.toString()
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Get the actual host - prefer x-forwarded-host for proxied requests (AWS Amplify/CloudFront)
  const forwardedHost = request.headers.get('x-forwarded-host')
  const host = forwardedHost || request.headers.get('host') || ''
  
  // Skip middleware for static assets, API routes, and Next.js internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/studio') ||
    // static files like .css, .js, .png, etc. — except old WordPress uploads (/wp-content/…pdf),
    // which go on to the CMS redirect list so old case-study PDFs can point at their new pages
    (pathname.includes('.') && !pathname.startsWith('/wp-content/'))
  ) {
    return NextResponse.next()
  }

  // Canonical www redirect: non-www → www (SEO best practice)
  // Skip for localhost, staging (stg.), preview deployments, and Amplify domains
  const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1')
  const isAmplifyDomain = host.includes('amplifyapp.com')
  const isStaging = host.startsWith('stg.')
  const isWww = host.startsWith('www.')
  
  // Redirect apex domain (movingwalls.com) to www.movingwalls.com
  if (
    !isLocalhost && 
    !isAmplifyDomain && 
    !isStaging && 
    !isWww &&
    (host === 'movingwalls.com' || host.endsWith('.movingwalls.com'))
  ) {
    // Construct the redirect URL explicitly to ensure correct protocol and host
    const protocol = request.headers.get('x-forwarded-proto') || 'https'
    const newHost = host === 'movingwalls.com' ? 'www.movingwalls.com' : `www.${host}`
    const redirectUrl = `${protocol}://${newHost}${pathname}${request.nextUrl.search}`
    return NextResponse.redirect(redirectUrl, 301)
  }

  // Normalize: strip trailing slash for consistent matching
  const normalizedPath = pathname.endsWith('/') && pathname !== '/'
    ? pathname.slice(0, -1)
    : pathname

  const redirects = await fetchRedirects()

  if (redirects.length) {
    const match = redirects.find((r) => {
      const normalizedSource = r.source.endsWith('/') && r.source !== '/'
        ? r.source.slice(0, -1)
        : r.source
      return normalizedSource.toLowerCase() === normalizedPath.toLowerCase()
    })

    if (match) {
      const normalizedDestination = match.destination.endsWith('/') && match.destination !== '/'
        ? match.destination.slice(0, -1)
        : match.destination

      // Skip self-referencing redirects (e.g., /careers/ -> /careers)
      // The trailing-slash handler below will take care of slash normalization
      if (!match.destination.startsWith('http') && normalizedDestination.toLowerCase() === normalizedPath.toLowerCase()) {
        // Fall through to trailing-slash handler
      } else {
        // Redirect to a different path or external URL
        const destination = match.destination.startsWith('http')
          ? match.destination
          : buildRedirectUrl(request, match.destination)

        return NextResponse.redirect(destination, {
          status: match.permanent ? 301 : 302,
        })
      }
    }
  }

  // Old WordPress language-prefixed URLs (/ja/…, /ko/…, /id/…) → the matching live page.
  // Runs after the CMS redirects so an explicit rule in Studio always wins.
  const legacyTarget = legacyLanguageRedirect(normalizedPath)
  if (legacyTarget) {
    // If the unprefixed path is itself an old URL with a CMS rule (e.g. /ja/measurement → /measurement →
    // /mw-measure), go straight to the final page in one hop.
    const next = redirects.find((r) => r.source.replace(/\/$/, '').toLowerCase() === legacyTarget.toLowerCase())
    const finalTarget = next && !next.destination.startsWith('http') ? next.destination : legacyTarget
    return NextResponse.redirect(buildRedirectUrl(request, finalTarget), 301)
  }

  // Handle trailing slash normalization (since skipTrailingSlashRedirect is enabled)
  if (pathname !== normalizedPath) {
    return NextResponse.redirect(buildRedirectUrl(request, normalizedPath), 301)
  }

  // Proposal pages are a funnel: the root layout reads this header and renders no
  // site header, footer or global CTA there (Rif, 11 Nov 2026).
  if (pathname === '/proposals' || pathname.startsWith('/proposals/')) {
    const h = new Headers(request.headers)
    h.set('x-mw-funnel', '1')
    return NextResponse.next({ request: { headers: h } })
  }

  // Pages written in a site language (e.g. /locations/indonesia-id): menu and footer follow the page's language,
  // and the visit sets the site language so the rest of the site continues in it.
  const pageLocale = pageLocaleForPath(normalizedPath)
  if (pageLocale) {
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-page-locale', pageLocale)
    const response = NextResponse.next({ request: { headers: requestHeaders } })
    if (request.cookies.get('locale')?.value !== pageLocale) {
      response.cookies.set('locale', pageLocale, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
    }
    return response
  }

  // Pages in a language the site menu doesn't have (-ms/-th/-vi): only the <html lang> follows the page.
  const htmlLang = normalizedPath.match(/^\/locations\/[a-z0-9-]+-(ms|th|vi)(\/|$)/)?.[1]
  if (htmlLang) {
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-page-html-lang', htmlLang)
    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  return NextResponse.next()
}

// Translated pages whose language is also a site language. The -ms/-th/-vi pages aren't (menu stays visitor's language).
//   /locations/japan-ja, /locations/china-zh/beijing, /locations/americas-es, /locations/indonesia-id/jakarta …
//   /blog/…-zh posts, and root landing pages like /japan-transit-media-guide-ja
function pageLocaleForPath(path: string): string | null {
  const loc = path.match(/^\/locations\/[a-z0-9-]+-(zh|ja|id|es|pt|ko)(\/|$)/)
  if (loc) return loc[1]
  const blog = path.match(/^\/blog\/[A-Za-z0-9-]+-(zh|ja|ko)$/)
  if (blog) return blog[1]
  const root = path.match(/^\/[A-Za-z0-9-]+-(ja|zh|ko)$/)
  if (root) return root[1]
  return null
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
