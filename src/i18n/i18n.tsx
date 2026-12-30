import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_LANG, isLangCode, type LangCode } from './languages'
import { UI, type UiKey } from './ui-strings'

const STORAGE_KEY = 'lang'

interface I18n {
  lang: LangCode
  setLang: (lang: LangCode) => void
  /** Interface text for the current language (English until translations arrive). */
  t: (key: UiKey) => string
  /** Called by the data loader with the translation map for `lang`. */
  setTranslations: (map: Record<string, string>) => void
}

const I18nContext = createContext<I18n | null>(null)

function initialLang(): LangCode {
  // English unless the visitor already picked another language on this site.
  const saved = localStorage.getItem(STORAGE_KEY)
  return isLangCode(saved) ? saved : DEFAULT_LANG
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(initialLang)
  const [map, setTranslations] = useState<Record<string, string>>({})

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: LangCode) => {
    localStorage.setItem(STORAGE_KEY, next)
    setLangState(next)
  }, [])

  const value = useMemo<I18n>(() => ({
    lang, setLang, setTranslations,
    t: (key) => (lang === DEFAULT_LANG ? UI[key] : map[UI[key]] ?? UI[key]),
  }), [lang, map, setLang])

  return <I18nContext value={value}>{children}</I18nContext>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>')
  return ctx
}
