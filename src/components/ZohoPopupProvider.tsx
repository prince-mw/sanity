'use client'

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { appendReferrerName } from '@/lib/referrerName'
import { appendUTMsToUrl, rememberAttribution } from '@/lib/utmCookies'
import { useLocale } from '@/i18n/LocaleContext'
import { trackFormOpen } from '@/lib/formTracking'
import { leadFormLangFor } from '@/lib/leadFormText'
import { LeadForm } from './forms/LeadForm'

interface ZohoPopupContextType {
  /** Opens a popup iframe for an arbitrary Zoho form URL, independent of the current page. */
  openZohoPopup: (url: string, title?: string) => void
  closeZohoPopup: () => void
  isOpen: boolean
  /**
   * The current page's own contact form URL (e.g. a location/city's contactFormUrl), set by that
   * page on mount. Consumers like the navbar CTA read this to open the right form for wherever
   * the visitor currently is, falling back to their default behavior when it's null.
   */
  currentPageFormUrl: string | null
  setCurrentPageFormUrl: (url: string | null) => void
  /**
   * Set by the inventory countries' location pages (useOwnLeadForm): while set, every Zoho form these
   * pages, their Sanity sections and the navbar would open becomes the website's own lead form, with
   * the same fields (Rif/Mehul, 17 Dec 2026). Null everywhere else: the rest of the site is unchanged.
   */
  setOwnLeadForm: (country: string | null) => void
}

const ZohoPopupContext = createContext<ZohoPopupContextType | undefined>(undefined)

// Default popup heading on translated location pages, keyed by the slug's language suffix
const TRANSLATED_TITLES: Record<string, string> = { zh: '联系我们', es: 'Contáctenos', pt: 'Fale Conosco' }

export function ZohoPopupProvider({ children }: { children: ReactNode }) {
  const [activeUrl, setActiveUrl] = useState<string | null>(null)
  // Full iframe src, built once when the popup opens: the GA linker (_gl) appended by
  // appendUTMsToUrl changes over time, so rebuilding it on every render would reload the form.
  const [activeSrc, setActiveSrc] = useState('')
  const [activeTitle, setActiveTitle] = useState('Contact Us')
  const [currentPageFormUrl, setCurrentPageFormUrl] = useState<string | null>(null)
  const [ownLeadForm, setOwnLeadForm] = useState<string | null>(null)
  const [ownTitle, setOwnTitle] = useState<string | null>(null)
  const pathname = usePathname()
  const { t } = useLocale()
  // Keep the landing URL's UTM/gclid for the visit, for the website's own lead form (see getAttribution)
  useEffect(() => { rememberAttribution() }, [])

  const openZohoPopup = useCallback((url: string, title?: string) => {
    if (!url) return
    // OWN_FORM can be clicked a moment before the page has named its country: remember it, the form opens when it has.
    if (ownLeadForm || url === OWN_FORM) { setOwnTitle(title || t('ui.shared.contactUs')); return }
    trackFormOpen(url, 'popup')
    setActiveUrl(url)
    setActiveSrc(appendUTMsToUrl(appendReferrerName(url, pathname)))
    // Translated location pages (/locations/china-zh/..., /locations/americas-pt) get a heading in their language
    const lang = pathname.match(/^\/locations\/[^/]+-(zh|es|pt)(\/|$)/)?.[1]
    setActiveTitle(title || (lang ? TRANSLATED_TITLES[lang] : t('ui.shared.contactUs')))
  }, [pathname, t, ownLeadForm])

  const closeZohoPopup = useCallback(() => setActiveUrl(null), [])

  return (
    <ZohoPopupContext.Provider
      value={{ openZohoPopup, closeZohoPopup, isOpen: activeUrl !== null || ownTitle !== null, currentPageFormUrl: currentPageFormUrl ?? (ownLeadForm ? OWN_FORM : null), setCurrentPageFormUrl, setOwnLeadForm }}
    >
      {children}
      {ownLeadForm && <LeadForm open={ownTitle !== null} onClose={() => setOwnTitle(null)} purpose="enquiry" country={ownLeadForm} lang={leadFormLangFor(pathname)} title={ownTitle ?? undefined} />}
      <AnimatePresence>
        {activeUrl && (
          <div data-form-popup className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeZohoPopup} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden z-10"
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-mw-blue-600 to-mw-blue-700">
                <h3 className="text-lg font-semibold text-white">{activeTitle}</h3>
                <button onClick={closeZohoPopup} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="h-[70vh]">
                <iframe
                  src={activeSrc}
                  width="100%"
                  height="100%"
                  frameBorder={0}
                  style={{ border: 'none' }}
                  title={activeTitle}
                  allow="geolocation"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ZohoPopupContext.Provider>
  )
}

export function useZohoPopup() {
  const context = useContext(ZohoPopupContext)
  if (context === undefined) {
    throw new Error('useZohoPopup must be used within a ZohoPopupProvider')
  }
  return context
}

/** Stands in for a form URL on pages that use the website's own form, for buttons on a page with no Zoho form of its own. */
export const OWN_FORM = 'website-lead-form'

/** On an inventory country's location page: open the website's own lead form instead of any Zoho form. */
export function useOwnLeadForm(country: string | null | undefined) {
  const { setOwnLeadForm } = useZohoPopup()
  useEffect(() => {
    setOwnLeadForm(country || null)
    return () => setOwnLeadForm(null)
  }, [country, setOwnLeadForm])
}

/** Heuristic: does this link point at a Zoho form (vs. an ordinary internal/external link)? */
export function isZohoFormUrl(url?: string | null): url is string {
  if (!url) return false
  return /zohopublic\.[a-z.]+|forms\.zoho\.com/i.test(url)
}
