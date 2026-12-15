'use client';

import { useCallback } from 'react';
import { useLocale } from './LocaleContext';
import { usePageTranslationsContext } from './PageTranslationsContext';
import { translateDeep, translateString, type PageTranslations } from '@/lib/pageTranslations';

// Page-copy translation for the visitor's language (see src/lib/pageTranslations.ts).
//   tr('English text')  → translated string, or the English when there's no translation
//   deep(object)        → same object with every visible string translated
// Translations come from the argument, or else from the nearest <PageTranslationsProvider>.
export function usePageTr(translations?: PageTranslations) {
  const { locale } = useLocale();
  const fromContext = usePageTranslationsContext();
  const source = translations ?? fromContext;
  const map = locale === 'en' ? undefined : source?.[locale];
  const tr = useCallback((s: string) => translateString(s, map), [map]);
  const deep = useCallback(<T,>(v: T): T => translateDeep(v, map), [map]);
  return { tr, deep };
}
