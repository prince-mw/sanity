'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { PageTranslations } from '@/lib/pageTranslations';

// Makes a page's copy translations (see src/lib/pageTranslations.ts) available to every component on the
// page, so section components can call usePageTr() without the translations being passed down as props.
const PageTranslationsContext = createContext<PageTranslations | undefined>(undefined);

export function PageTranslationsProvider({ translations, children }: { translations: PageTranslations; children: ReactNode }) {
  return <PageTranslationsContext.Provider value={translations}>{children}</PageTranslationsContext.Provider>;
}

export function usePageTranslationsContext() {
  return useContext(PageTranslationsContext);
}
