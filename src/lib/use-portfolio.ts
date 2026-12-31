import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { portfolio } from '@/data/portfolio'
import { useI18n } from '@/i18n/i18n'
import { DEFAULT_LANG } from '@/i18n/languages'
import { localize } from '@/i18n/translatable'
import { prefersReducedMotion } from './motion'
import type { Portfolio } from './types'

/** One file per language: English text -> translation. Only the chosen language is downloaded. */
const TRANSLATIONS = import.meta.glob<Record<string, string>>('../data/translations/*.json', { import: 'default' })

/** The site's content in the current language; null until a saved non-English language has loaded. */
export function usePortfolio() {
  const { lang, setTranslations } = useI18n()
  const [page, setPage] = useState<{ data: Portfolio; lang: string } | null>(lang === DEFAULT_LANG ? { data: portfolio, lang } : null)

  const shownLang = useRef(page?.lang)

  useEffect(() => {
    let isCurrent = true
    const show = (map: Record<string, string>) => {
      const swap = () => {
        if (!isCurrent) return
        shownLang.current = lang
        setTranslations(map)
        setPage({ data: localize(portfolio, map), lang })
      }
      // Choosing another language uncovers the translated page from the button outwards (see index.css).
      const isSwitch = shownLang.current !== undefined && shownLang.current !== lang
      if (isSwitch && 'startViewTransition' in document && !prefersReducedMotion()) document.startViewTransition(() => flushSync(swap))
      else swap()
    }
    const load = TRANSLATIONS[`../data/translations/${lang}.json`]
    if (!load) show({})
    else load().then(show, (e: unknown) => {
      console.warn(`Translation ${lang} unavailable, showing English:`, e)
      show({})
    })
    return () => { isCurrent = false }
  }, [lang, setTranslations])

  return page
}

/** YouTube id from youtu.be / watch?v= / embed links. */
export function youtubeId(url: string | null): string | null {
  if (!url) return null
  const match = url.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{11})/)
  return match ? match[1] : null
}
