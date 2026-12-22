'use client'

// The website's own lead form: a modal that posts to /api/leads and fires the
// GA4 conversion itself. Used on the inventory pages for "Enquire" and to
// unlock the ad mock-up download. Not a Zoho Forms iframe, so GA4 sees the
// conversion and the lead still lands in Zoho CRM (server side).

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { getAttribution } from '@/lib/utmCookies'
import { CRM_COUNTRIES } from '@/lib/crmCountries'
import { BUSINESS_TYPES, INTERESTS, dialCodeFor, DIAL_CODES } from '@/lib/leadFields'
import { LEAD_FORM_TEXT, type LeadFormLang } from '@/lib/leadFormText'

const dialCountryFor = (country: string, current = 'Malaysia') => DIAL_CODES.some(([c]) => c === country) ? country : current

export type LeadPurpose = 'enquiry' | 'mockup' | 'proposal'
export type LeadResult = { ok: true; owner?: { name: string; email: string | null } | null; leadId?: string | null }

type Props = {
  open: boolean
  onClose: () => void
  onSuccess?: (result: LeadResult) => void
  /** Called when the visitor already used their one mock-up on another site. */
  onAlreadyUsed?: (info: { siteName?: string; owner?: { name: string; email: string | null } | null }) => void
  /** Hide the built-in thank-you; the caller shows its own. */
  closeOnSuccess?: boolean
  purpose: LeadPurpose
  siteId?: string
  siteName?: string
  title?: string
  intro?: ReactNode
  /** For mock-up downloads: the clean PNG as a data URL, attached to the lead. */
  mockupDataUrl?: string | null
  submitLabel?: string
  /** The country the visitor is looking at: the form's default Country and phone code. */
  country?: string
  /** Language of the labels (the location page's language edition); values sent to the CRM stay English. */
  lang?: LeadFormLang
}

declare global { interface Window { gtag?: (...args: unknown[]) => void; dataLayer?: unknown[] } }

/** Google Ads conversions fired by this form directly, per market (account 375-972-7500):
 *  Malaysia "Malaysia Contact Form" (also the GTM tag "Malaysia Ads" inside the Zoho form),
 *  Vietnam "Vietnam Contact Form" (created 17 Dec 2026; Vietnam had no conversion before). */
const ADS_ID = 'AW-17911316241'
const ADS_LABEL: Record<string, string> = { Malaysia: 'IzULCKeq-dMcEJH-49xC', Vietnam: 'SSq8CPP9qs4dEJH-49xC' }

const FORM_NAME: Record<LeadPurpose, string> = { enquiry: 'WebsiteEnquiry', mockup: 'WebsiteMockup', proposal: 'WebsiteProposal' }

function track(event: string, params: Record<string, unknown>) {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', event, params)
    else (window.dataLayer ||= []).push({ event, ...params })
  } catch { /* analytics must never break the form */ }
}

export function LeadForm({ open, onClose, onSuccess, onAlreadyUsed, closeOnSuccess, purpose, siteId, siteName, title, intro, mockupDataUrl, submitLabel, country: pageCountry, lang = 'en' }: Props) {
  const T = LEAD_FORM_TEXT[lang]
  const countryName = (c: string) => T.countries[c] ?? c
  const defaultCountry = pageCountry && CRM_COUNTRIES.includes(pageCountry) ? pageCountry : 'Malaysia'
  const [dialCountry, setDialCountry] = useState(dialCountryFor(defaultCountry))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const startedAt = useRef(Date.now())
  const first = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    startedAt.current = Date.now()
    setError(null); setEmailError(null); setDone(false); setDialCountry(dialCountryFor(defaultCountry))
    // Same per-page funnel signal the Zoho popups send (lib/formTracking): visits -> form opens -> leads.
    track('form_open', { form_name: FORM_NAME[purpose], form_method: 'popup', page_path: location.pathname })
    const t = setTimeout(() => first.current?.focus(), 50)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose, purpose, defaultCountry])

  if (!open) return null

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true); setError(null); setEmailError(null)
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const body = {
      ...f, phone: `${dialCodeFor(dialCountry)} ${f.phone ?? ''}`.trim(), purpose, siteId, siteName, pageUrl: location.href, startedAt: startedAt.current,
      utm: getAttribution(), mockup: purpose === 'mockup' ? mockupDataUrl ?? undefined : undefined,
    }
    const r = await fetch('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    setBusy(false)
    const j = await r?.json().catch(() => null)
    if (r && r.status === 409 && j?.error === 'already-used') { onAlreadyUsed?.({ siteName: j.siteName, owner: j.owner }); onClose(); return }
    // An address that can't receive mail: say so next to the field, not at the bottom of a long form.
    if (r && j?.field === 'email') { setEmailError(T.emailWrong); form.querySelector<HTMLInputElement>('[name=email]')?.focus(); return }
    if (!r || !r.ok) { setError(lang === 'en' ? j?.error ?? T.error : T.error); return }
    // Conversion events: they only reach Google when the production analytics config is loaded (nothing on staging).
    const leadParams = { form_name: FORM_NAME[purpose], lead_purpose: purpose, country: f.country, business_type: f.businessType, interest: f.interest, site_id: siteId, site_name: siteName, currency: 'MYR', value: purpose === 'mockup' ? 20 : purpose === 'proposal' ? 30 : 50 }
    track('generate_lead', leadParams)
    // The Google Ads conversions the campaigns count (checked in GTM and Google Ads, 17 Dec 2026): the Zoho country
    // forms send generate_lead_<country> to GA4, imported into Google Ads for Indonesia, Singapore, the Philippines and
    // Thailand; Malaysia and Vietnam count Google Ads conversions (ADS_LABEL). Sent the same way here, for the market whose page the visitor is on.
    track(`generate_lead_${defaultCountry.toLowerCase().replace(/\s+/g, '_')}`, leadParams)
    const adsLabel = ADS_LABEL[defaultCountry]
    if (adsLabel && typeof window.gtag === 'function') {
      try {
        window.gtag('config', ADS_ID, { send_page_view: false })
        window.gtag('event', 'conversion', { send_to: `${ADS_ID}/${adsLabel}` })
      } catch { /* analytics must never break the form */ }
    }
    if (purpose === 'mockup') track('page_view', { page_location: `${location.origin}/mockup/thank-you`, page_title: 'Mock-up registered' })
    if (closeOnSuccess) onClose(); else setDone(true)
    onSuccess?.(j ?? { ok: true })
  }

  const heading = title ?? (purpose === 'mockup' ? 'See your ad on this screen' : purpose === 'proposal' ? 'Register once to build proposals' : `Enquire about ${siteName ?? 'this site'}`)
  const field = (name: string, label: string, type = 'text', required = true, extra: Record<string, unknown> = {}) => (
    <label key={name} className="block">
      <span className="text-sm font-semibold text-gray-700">{label}{required ? '' : <span className="font-normal text-gray-400"> {T.optional}</span>}</span>
      <input ref={name === 'firstName' ? first : undefined} name={name} type={type} required={required} autoComplete={type === 'email' ? 'email' : name === 'firstName' ? 'given-name' : name === 'lastName' ? 'family-name' : name === 'company' ? 'organization' : 'on'}
        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-mw-blue-500 focus:outline-none" {...extra} />
    </label>
  )

  // Our pop-ups sit above the cookie banner (z-9999), which used to cover the send button on a first visit (22 Dec 2026).
  return (
    <div className="fixed inset-0 z-[10000] !m-0 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4" role="dialog" aria-modal="true" lang={lang} aria-labelledby="lead-form-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-2xl">
        {done ? (
          <div>
            <h2 id="lead-form-title" className="text-xl font-bold text-[#2563eb]">{T.thanks}</h2>
            <p className="mt-2 text-gray-700">
              {purpose === 'mockup' ? 'Your mock-up is ready on the page.' : purpose === 'proposal' ? 'You can now build proposals.' : T.reply(countryName(defaultCountry))}
            </p>
            <button type="button" onClick={onClose} className="mw-tap mt-5 w-full rounded-lg bg-[#2563eb] px-4 py-2.5 font-semibold text-white hover:bg-[#1d4ed8]">{T.close}</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h2 id="lead-form-title" className="text-xl font-bold text-[#2563eb]">{heading}</h2>
            {intro && <div className="mt-1 text-sm text-gray-600">{intro}</div>}
            <div className="mt-4 space-y-3">
              {/* The fields of the country Zoho forms (MalaysiaContact etc.), in their order, so the CRM gets the same lead (Mehul, 17 Dec 2026). */}
              <div className="grid grid-cols-2 gap-3">
                {field('firstName', T.firstName)}
                {field('lastName', T.lastName, 'text', false)}
              </div>
              {field('company', T.company)}
              {field('email', T.email, 'email', true, { 'aria-describedby': 'lead-email-hint', 'aria-invalid': emailError ? true : undefined, onChange: () => setEmailError(null) })}
              <p id="lead-email-hint" role={emailError ? 'alert' : undefined} className={`-mt-2 ${emailError ? 'text-sm font-semibold text-red-600' : 'text-xs text-gray-500'}`}>{emailError ?? T.emailHint}</p>
              <label className="block">
                <span className="text-sm font-semibold text-gray-700">{T.phone}</span>
                <span className="mt-1 flex gap-2">
                  <select aria-label={T.dialCode} value={dialCountry} onChange={e => setDialCountry(e.target.value)} className="w-36 flex-shrink-0 rounded-lg border border-gray-300 bg-white px-2 py-2.5 text-base focus:border-mw-blue-500 focus:outline-none">
                    {DIAL_CODES.map(([c, code]) => <option key={c} value={c}>{code} {countryName(c)}</option>)}
                  </select>
                  <input name="phone" type="tel" required inputMode="tel" autoComplete="tel-national" pattern="[0-9 \(\)\-]{5,20}" title={T.numbersOnly} className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-mw-blue-500 focus:outline-none" />
                </span>
              </label>
              <fieldset>
                <legend className="text-sm font-semibold text-gray-700">{T.iAm}</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {BUSINESS_TYPES.map(b => (
                    <label key={b} className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 has-[:checked]:border-[#2563eb] has-[:checked]:bg-blue-50">
                      <input type="radio" name="businessType" value={b} required className="h-4 w-4 appearance-auto accent-[#2563eb]" style={{ appearance: 'auto' }} />{T.business[b]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="text-sm font-semibold text-gray-700">{T.country}</span>
                <select name="country" required defaultValue={defaultCountry} onChange={e => setDialCountry(dialCountryFor(e.target.value, dialCountry))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base focus:border-mw-blue-500 focus:outline-none">
                  {CRM_COUNTRIES.map(c => <option key={c} value={c}>{countryName(c)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-gray-700">{T.interest}</span>
                <select name="interest" required defaultValue={purpose === 'enquiry' ? '' : INTERESTS[0]} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base focus:border-mw-blue-500 focus:outline-none">
                  <option value="" disabled>{T.selectOne}</option>
                  {INTERESTS.map(i => <option key={i} value={i}>{T.interests[i]}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-gray-700">{T.message}{purpose === 'enquiry' ? '' : <span className="font-normal text-gray-400"> {T.optional}</span>}</span>
                <textarea name="message" rows={3} required={purpose === 'enquiry'} placeholder={T.messagePlaceholder} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-mw-blue-500 focus:outline-none" />
              </label>
              {purpose === 'proposal' && (
                <label className="flex items-start gap-2 text-sm text-gray-600">
                  <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 flex-shrink-0 appearance-auto accent-[#2563eb]" style={{ appearance: 'auto' }} />
                  <span>Yes, Moving Walls may contact me about this proposal and send me outdoor advertising news. I can unsubscribe at any time.</span>
                </label>
              )}
              {/* honeypot: hidden from people, filled by bots */}
              <div className="absolute -left-[9999px] top-0" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            </div>
            {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
            <p className="mt-3 text-xs text-gray-500">{T.agree}</p>
            <div className="mt-5 flex gap-3">
              <button type="submit" disabled={busy} className="mw-tap flex-1 rounded-lg bg-[#2563eb] px-4 py-2.5 font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60">
                {busy ? T.sending : submitLabel ?? (purpose === 'mockup' ? 'Show my mock-up' : purpose === 'proposal' ? 'Build my proposal' : T.send)}
              </button>
              <button type="button" onClick={onClose} className="mw-tap rounded-lg border border-gray-300 px-4 py-2.5 font-semibold text-gray-700">{T.cancel}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
