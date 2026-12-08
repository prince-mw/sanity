// Site photos as the website shows them (Rif, 7 Dec 2026, Dinesh's review: "make sure the
// inventory images fill the box"). About 1 in 7 Malaysian photos is a slide with the photo
// pasted small on a white page; /api/inventory/photo/<key> trims that border on the server
// (cached), so the photo fills its box like the others. Used for the cards, the site page and
// the details popup; the ad mock-up keeps the original, because its screen corners are
// measured on it. Safe in the browser and on the server.

/** The Inventory API's photo hosts (test-cdn = staging, cdn = production). */
export const INVENTORY_PHOTO_HOSTS = new Set(['test-cdn.movingwalls.com', 'cdn.movingwalls.com'])

const b64url = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** The address to show a site photo from: trimmed through our route for inventory photos, else as given. */
export function displayPhoto(url: string | null | undefined): string {
  if (!url) return ''
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' || !INVENTORY_PHOTO_HOSTS.has(u.hostname)) return url
    // The extension tells next/image (and caches) what it is; the key is the photo's own address.
    return `/api/inventory/photo/${b64url(url)}.jpg`
  } catch { return url }
}

export function photoFromKey(key: string): string | null {
  try {
    const s = key.replace(/\.jpg$/, '').replace(/-/g, '+').replace(/_/g, '/')
    const url = atob(s + '='.repeat((4 - (s.length % 4)) % 4))
    const u = new URL(url)
    return u.protocol === 'https:' && INVENTORY_PHOTO_HOSTS.has(u.hostname) ? url : null
  } catch { return null }
}

const ROUTE = '/api/inventory/photo/'

/**
 * next/image loader for our photo route: the route trims and resizes itself. Next's own resizer
 * (/_next/image) cannot read an API route on Amplify (it answered 404 on staging, 8 Dec 2026), so
 * these photos must never go through it.
 */
export const photoLoader = ({ src, width, quality }: { src: string; width: number; quality?: number }) =>
  `${src}?w=${width}&q=${quality ?? 75}`

/** Props for next/image: `<Image {...photoImage(url)} … />`. Inventory photos get the route and its loader. */
export function photoImage(url: string | null | undefined): { src: string; loader?: typeof photoLoader } {
  const src = displayPhoto(url)
  return src.startsWith(ROUTE) ? { src, loader: photoLoader } : { src }
}
