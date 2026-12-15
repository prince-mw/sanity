'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { trackFormOpen } from '@/lib/formTracking'

// Site-wide: fires form_open (method "inline") the first time an embedded Zoho form is at least
// 40% visible on a page view. Covers forms placed straight into a page (Sanity HTML embeds, landing
// page sections, ZohoFormEmbed). Popup forms are tracked when they open, so iframes marked
// data-form-popup are skipped here.
const ZOHO_FORM_IFRAME = 'iframe[src*="zohopublic.com"][src*="/form/"]'

export default function FormViewTracker() {
  const pathname = usePathname()

  useEffect(() => {
    const seen = new WeakSet<Element>()
    const watched = new WeakSet<Element>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || seen.has(e.target)) continue
          seen.add(e.target)
          io.unobserve(e.target)
          trackFormOpen((e.target as HTMLIFrameElement).src, 'inline')
        }
      },
      { threshold: 0.4 }
    )
    const scan = () => {
      document.querySelectorAll(ZOHO_FORM_IFRAME).forEach((el) => {
        if (watched.has(el) || el.closest('[data-form-popup]')) return
        watched.add(el)
        io.observe(el)
      })
    }
    scan()
    // Embeds often mount after hydration (HTML embeds, lazy sections), so keep watching the DOM
    let queued = false
    const mo = new MutationObserver(() => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        scan()
      })
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      mo.disconnect()
      io.disconnect()
    }
  }, [pathname])

  return null
}
