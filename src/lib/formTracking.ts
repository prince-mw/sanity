'use client'

// Sends a GA4 "form_open" event on OUR page when a visitor opens or sees a Zoho form.
//
// Why: form submissions (generate_lead_*) fire inside the Zoho iframe, so GA4 records them against
// the form's own URL, not the page the visitor was on. Leads are credited back to pages via
// referrername, but there was no signal for interest that didn't end in a submission. form_open
// gives a per-page funnel: visits -> form opens -> leads (shown on /internal-insights).
//
// method: 'popup'  = a CTA opened the form in a popup (counted every time it opens)
//         'inline' = an embedded form scrolled into view (counted once per page view)

type GtagFn = (...args: unknown[]) => void

/** "JapanContact" from https://forms.zohopublic.com/<org>/form/JapanContact/formperma/... */
export function zohoFormName(url: string | null | undefined): string {
  return url?.match(/\/form\/([^/?#]+)/)?.[1] || 'unknown'
}

export function trackFormOpen(formUrl: string | null | undefined, method: 'popup' | 'inline') {
  if (typeof window === 'undefined' || !formUrl) return
  const w = window as unknown as { gtag?: GtagFn; dataLayer?: unknown[] }
  const params = { form_name: zohoFormName(formUrl), form_method: method, page_path: window.location.pathname }
  if (typeof w.gtag === 'function') {
    w.gtag('event', 'form_open', params)
  } else {
    // GA loads lazily: queue the call the way gtag() itself does, so it is sent once GA starts
    w.dataLayer = w.dataLayer || []
    ;(function (..._args: unknown[]) {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments)
    })('event', 'form_open', params)
  }
}
