import { useId, useRef, type KeyboardEvent, type ToggleEvent } from 'react'
import { useI18n } from '@/i18n/i18n'
import { LANGUAGES, type LangCode } from '@/i18n/languages'
import './language-menu.css'

const WIDTH = 324
const ROW = 2 // languages side by side
const EDGE = 12 // kept free at the sides of the screen
const GAP = 10
const FOLD_MS = 240 // the menus fold away first, so they are not in the picture of the old page
const ROOMY = 370 // enough height for every language

/** The language picker: a menu that grows out of its button, upwards when there is more room above. */
export function LanguageMenu({ onChosen }: { onChosen: () => void }) {
  const { lang, setLang, t } = useI18n()
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  const place = (e: ToggleEvent) => {
    if (e.newState !== 'open' || !button.current || !menu.current) return
    const box = button.current.getBoundingClientRect()
    const width = document.documentElement.clientWidth
    const below = window.innerHeight - box.bottom, above = box.top
    const isBelow = below > ROOMY || below >= above
    const left = Math.max(EDGE, Math.min(box.right - WIDTH, width - WIDTH - EDGE))
    Object.assign(menu.current.style, {
      width: `${WIDTH}px`,
      left: `${left}px`,
      top: isBelow ? `${box.bottom + GAP}px` : 'auto',
      bottom: isBelow ? 'auto' : `${window.innerHeight - box.top + GAP}px`,
      maxHeight: `${(isBelow ? below : above) - GAP - EDGE}px`,
      transformOrigin: `${box.left + box.width / 2 - left}px ${isBelow ? `${-GAP}px` : `calc(100% + ${GAP}px)`}`,
    })
  }

  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('button') ?? [])]

  const onKeyDown = (e: KeyboardEvent) => {
    const all = items(), at = all.indexOf(document.activeElement as HTMLElement)
    const next = { ArrowDown: at + ROW, ArrowUp: at - ROW, ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: -1 }[e.key]
    if (e.key === 'Tab') menu.current?.hidePopover()
    if (next === undefined) return
    e.preventDefault()
    all.at(next % all.length)?.focus()
  }

  const choose = (code: LangCode) => {
    menu.current?.hidePopover()
    if (code !== lang) {
      // The new language spreads over the page from here (see index.css).
      const box = button.current!.getBoundingClientRect()
      document.documentElement.style.setProperty('--switch-at', `${box.left + box.width / 2}px ${box.top + box.height / 2}px`)
      setTimeout(() => setLang(code), FOLD_MS)
    }
    onChosen()
  }

  return (
    <>
      <button ref={button} type="button" className="language-button" popoverTarget={id} aria-haspopup="menu" aria-label={`${t('language')}: ${LANGUAGES.find((l) => l.code === lang)!.name}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
        <span lang={lang}>{LANGUAGES.find((l) => l.code === lang)!.name}</span>
        <svg className="language-button__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={t('language')}
        className="language-menu"
        data-lenis-prevent // the wheel scrolls the menu, not the page
        onBeforeToggle={place}
        onToggle={(e) => { if (e.newState === 'open') items().find((el) => el.ariaChecked === 'true')?.focus({ preventScroll: true }) }}
        onKeyDown={onKeyDown}
      >
        {LANGUAGES.map((l) => (
          <button key={l.code} type="button" role="menuitemradio" aria-checked={l.code === lang} tabIndex={-1} lang={l.code} className="language-menu__item" onClick={() => choose(l.code)}>
            {l.name}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" /></svg>
          </button>
        ))}
      </div>
    </>
  )
}
