// Reads UTM/click-id cookies (utm_source, utm_medium, utm_campaign, utm_term,
// utm_content, gclid, fbclid). These cookies are written by Zoho's own ZFAdvLead
// tracking script (pasted into the CMS "Zoho lead tracking" field) — our own
// duplicate writer (ZohoUTMTracker.tsx) was removed since it did the exact same
// job. Used by FormPopupProvider and ZohoFormEmbed to pre-fill/append UTM values.

const ALL_PARAMS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'gclid', 'fbclid',
] as const

function getCookie(name: string): string | undefined {
  const parts = document.cookie.split('; ')
  for (const part of parts) {
    const [key, ...rest] = part.split('=')
    if (key === name && rest.length) {
      return decodeURIComponent(rest.join('='))
    }
  }
  return undefined
}

export function getUTMCookies(): Record<string, string> {
  if (typeof document === 'undefined') return {}

  const result: Record<string, string> = {}
  for (const param of ALL_PARAMS) {
    const val = getCookie(param)
    if (val) result[param] = val
  }
  return result
}

/**
 * Appends the visitor's UTM/click-id cookies (see getUTMCookies) onto a Zoho form URL as
 * query params, so the form's own hidden fields (and its ${zf:UTM_PARAM}-style email merge
 * tags) get populated on submission. No-op for non-Zoho URLs, and never overwrites a param
 * the URL already has. Client-only — cookies aren't available during SSR, so call this from
 * an effect/event handler, not directly during render on a page that could be server-rendered.
 */
export function appendUTMsToUrl(url: string): string {
  if (!url.includes('formperma')) return url
  const cookies = getUTMCookies()
  let result = url
  for (const [key, val] of Object.entries(cookies)) {
    const regex = new RegExp('[?&]' + key + '=')
    if (!regex.test(result)) {
      result += (result.includes('?') ? '&' : '?') + key + '=' + encodeURIComponent(val)
    }
  }
  return appendGaLinker(result)
}

/**
 * Adds GA4's cross-domain linker (_gl) so the GTM/GA4 tag inside the Zoho iframe (where
 * zf_formsubmit fires) continues the visitor's movingwalls.com session instead of starting a
 * new one on forms.zohopublic.com.
 *
 * GA4's cross-domain setting (forms.zohopublic.com is on its linker list) makes gtag decorate
 * links to that domain on mousedown, but it never sees an iframe src set from JS. So we hand it
 * a hidden link to the form, fire mousedown, and keep the decorated URL. If GA hasn't loaded
 * (blocked, or consent declined) nothing decorates the link and the URL is returned unchanged.
 * The _gl value expires after about two minutes, so call this when the iframe is about to load.
 */
function appendGaLinker(url: string): string {
  if (typeof document === 'undefined' || !document.body || /[?&]_gl=/.test(url)) return url
  try {
    const link = document.createElement('a')
    link.href = url
    link.style.display = 'none'
    document.body.appendChild(link)
    link.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    const decorated = link.href
    link.remove()
    return /[?&]_gl=/.test(decorated) ? decorated : url
  } catch {
    return url
  }
}

const SESSION_KEY = 'mw_attribution'

/**
 * UTM/click-id values for the website's own lead form: the landing URL's own params (kept for the visit in
 * sessionStorage, so a visitor who browses on before sending the form keeps them), over the Zoho cookies above.
 * Why: the Google click id must reach Zoho CRM (UTM_GCLID) for the offline conversion import, and the cookies
 * come from Zoho's script, which goes when Zoho Forms are retired (Rif, 21 Dec 2026).
 */
export function getAttribution(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  let saved: Record<string, string> = {}
  try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}') } catch { /* private mode */ }
  const fromUrl: Record<string, string> = {}
  const params = new URLSearchParams(window.location.search)
  for (const key of ALL_PARAMS) {
    const val = params.get(key)
    if (val) fromUrl[key] = val.slice(0, 200)
  }
  if (Object.keys(fromUrl).length) {
    saved = { ...saved, ...fromUrl }
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(saved)) } catch { /* private mode */ }
  }
  return { ...getUTMCookies(), ...saved }
}

/** Call once per page load so the landing URL's params are kept even if the form opens on a later page. */
export function rememberAttribution(): void { getAttribution() }
