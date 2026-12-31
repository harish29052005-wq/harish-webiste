// Shared by the browser app, the Worker and scripts/translate.mjs — keep it free of DOM code.
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'kn', name: 'ಕನ್ನಡ' },
  { code: 'ta', name: 'தமிழ்' },
  { code: 'te', name: 'తెలుగు' },
  { code: 'mr', name: 'मराठी' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'pt', name: 'Português' },
  { code: 'ru', name: 'Русский' },
  { code: 'ms', name: 'Melayu' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
  { code: 'zh', name: '简体中文' },
  { code: 'zh-TW', name: '繁體中文' },
] as const

export type LangCode = (typeof LANGUAGES)[number]['code']
export const DEFAULT_LANG: LangCode = 'en'

export const isLangCode = (value: unknown): value is LangCode =>
  LANGUAGES.some((l) => l.code === value)
