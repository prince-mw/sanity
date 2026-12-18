"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { getBackgroundClasses, getMaxWidthClasses, type BackgroundColor, type MaxWidth } from "./utils";
import { sanitizeHtml } from "@/lib/sanitize";
import { useZohoPopup, isZohoFormUrl } from "../../ZohoPopupProvider";
import { appendReferrerName } from "@/lib/referrerName";
import { appendUTMsToUrl } from "@/lib/utmCookies";

interface CustomEmbedSectionProps {
  title?: string;
  code?: string;
  maxWidth?: MaxWidth;
  backgroundColor?: BackgroundColor;
  /** The embed is the page's hero (e.g. /locations/americas): show it straight away, no fade-in. */
  noFade?: boolean;
  /** `code` was already sanitised on the server — skip running DOMPurify again in the browser. */
  preSanitized?: boolean;
}

function closeModal(modal: HTMLElement) {
  modal.style.display = 'none';
  document.body.style.overflow = '';
  const frame = modal.querySelector('iframe');
  if (frame) frame.setAttribute('src', 'about:blank');
}

// CMS-pasted custom HTML goes through sanitizeHtml(), which strips onclick
// attributes and <script> tags (an XSS precaution — see src/lib/sanitize.ts).
// So a popup-on-click pattern authored in a custom embed can't wire itself up
// with inline onclick/script; instead it marks up its trigger/overlay/close
// elements with data-modal-open/-root/-close, and this shared, trusted
// delegated handler does the actual opening/closing.
export function useCustomEmbedModals() {
  const { openZohoPopup } = useZohoPopup();
  const pathname = usePathname();

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      const opener = target.closest<HTMLElement>('[data-modal-open]');
      if (opener) {
        const modalId = opener.getAttribute('data-modal-open');
        const modal = modalId ? document.getElementById(modalId) : null;
        if (modal) {
          e.preventDefault();
          const frame = modal.querySelector('iframe');
          let src = opener.getAttribute('href');
          // Bespoke modals (data-modal-open) skip the shared Zoho popup, so if the
          // link they open happens to be a Zoho form (e.g. an RSVP button), tag it
          // with the same referrer/UTM data every other form submission gets.
          if (src && isZohoFormUrl(src)) {
            src = appendUTMsToUrl(appendReferrerName(src, pathname));
          }
          if (frame && src) frame.setAttribute('src', src);
          modal.style.display = 'flex';
          document.body.style.overflow = 'hidden';
        }
        return;
      }

      // A plain <a href="https://forms.zohopublic.../..."> pasted into custom HTML —
      // open it the same way the rest of the site does (CTABannerSection etc.): a
      // shared popup, not a new tab. Explicit data-modal-open links (above) still
      // take priority for embeds that want their own bespoke modal.
      const zohoLink = target.closest<HTMLAnchorElement>('a[href]');
      if (zohoLink && isZohoFormUrl(zohoLink.getAttribute('href'))) {
        e.preventDefault();
        openZohoPopup(zohoLink.getAttribute('href')!, zohoLink.textContent?.trim() || undefined);
        return;
      }

      const closer = target.closest<HTMLElement>('[data-modal-close]');
      if (closer) {
        const modal = closer.closest<HTMLElement>('[data-modal-root]');
        if (modal) closeModal(modal);
        return;
      }

      const overlay = target.closest<HTMLElement>('[data-modal-root]');
      if (overlay && target === overlay) closeModal(overlay);
    };

    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      document.querySelectorAll<HTMLElement>('[data-modal-root]').forEach((modal) => {
        if (modal.style.display === 'flex') closeModal(modal);
      });
    };

    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeydown);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeydown);
    };
  }, [openZohoPopup]);
}

export function CustomEmbedSection({
  title,
  code,
  maxWidth = 'full',
  backgroundColor = 'transparent',
  noFade = false,
  preSanitized = false,
}: CustomEmbedSectionProps) {
  useCustomEmbedModals();

  const bgClasses = getBackgroundClasses(backgroundColor);
  const isFull = maxWidth === 'full';
  const widthClasses = getMaxWidthClasses(maxWidth);

  if (!code) return null;

  return (
    <section className={`mw-embed ${isFull ? '' : 'py-6 md:py-8'} ${bgClasses}`}>
      <div className={isFull ? '' : 'container mx-auto px-4'}>
        {/* Fades in on scroll via opacity only — no transform/y-translate. A transform
            on this wrapper would make it the containing block for any `position: fixed`
            element inside the embedded HTML (e.g. a custom contact-popup modal), so the
            modal would position itself relative to this wrapper instead of the viewport —
            getting clipped behind the site's fixed header instead of centering on screen. */}
        {/* noFade: the embed is the hero, so its text must paint from the server HTML before JavaScript loads (PageSpeed LCP) */}
        <motion.div
          {...(noFade ? {} : { initial: { opacity: 0 }, whileInView: { opacity: 1 }, viewport: { once: true }, transition: { duration: 0.6 } })}
          className={isFull ? '' : `${widthClasses} mx-auto`}
        >
          <div 
            className="custom-embed"
            dangerouslySetInnerHTML={{ __html: preSanitized ? code : sanitizeHtml(code) }}
          />
        </motion.div>
      </div>

      {/* Styles for common embeds */}
      <style jsx global>{`
        .custom-embed iframe {
          max-width: 100%;
          border-radius: 0.5rem;
        }
        .custom-embed img {
          max-width: 100%;
          height: auto;
        }
      `}</style>
    </section>
  );
}
