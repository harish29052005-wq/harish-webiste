import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '@/i18n/i18n'
import { isLangCode, LANGUAGES } from '@/i18n/languages'
import { setScrollLocked } from '@/lib/motion'
import './navbar.css'

// Small line icons beside each link (24px grid, stroked).
const ICONS: Record<string, string> = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  about: 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 20c1-4 4-6 7-6s6 2 7 6',
  experience: 'M4 8h16v11H4zM9 8V5h6v3',
  projects: 'M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z',
  skills: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  education: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
  contact: 'M4 6h16v12H4zM4 7l8 6 8-6',
}

const NAV_LINKS = [
  { id: 'home', label: 'navHome' },
  { id: 'about', label: 'navAbout' },
  { id: 'skills', label: 'navSkills' },
  { id: 'projects', label: 'navProjects' },
  { id: 'experience', label: 'navExperience' },
  { id: 'education', label: 'navEducation' },
  { id: 'contact', label: 'navContact' },
] as const

const SCROLL_THRESHOLD = 12
const DESKTOP_QUERY = '(min-width: 960px)' // keep in sync with navbar.css

export function Navbar({ name, avatar }: { name: string; avatar?: string | null }) {
  const { lang, setLang, t } = useI18n()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [activeId, setActiveId] = useState<string>(NAV_LINKS[0].id)

  const links = useRef<HTMLUListElement>(null)

  // One highlight slides from link to link (computers only; the phone menu marks its link in place).
  useLayoutEffect(() => {
    const list = links.current
    if (!list) return
    const place = () => {
      const link = list.querySelector<HTMLElement>('.navbar__link--active')
      if (!link) return
      list.style.setProperty('--pill-x', `${link.offsetLeft}px`)
      list.style.setProperty('--pill-width', `${link.offsetWidth}px`)
    }
    place()
    const observer = new ResizeObserver(place) // fonts arriving, window resizing
    observer.observe(list)
    return () => observer.disconnect()
  }, [activeId, lang])

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > SCROLL_THRESHOLD)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Highlight the link of whichever section is in the middle of the viewport.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveId(entry.target.id)
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    for (const { id } of NAV_LINKS) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [lang]) // sections remount when the language changes

  // Close the mobile menu if the viewport grows to desktop (rotation, resize).
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY)
    const onChange = (e: MediaQueryListEvent) => e.matches && setIsMenuOpen(false)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    setScrollLocked(isMenuOpen)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isMenuOpen])

  return (
    <header
      className={`navbar ${isScrolled ? 'navbar--scrolled' : ''} ${isMenuOpen ? 'navbar--menu-open' : ''}`}
    >
      <nav className="navbar__inner" aria-label="Main">
        <a href="#home" className="navbar__logo" onClick={() => setIsMenuOpen(false)}>
          {avatar && <img className="navbar__avatar" src={avatar} alt="" width={34} height={34} />}
          <span className="navbar__name">{name}</span>
        </a>

        <ul ref={links} className={`navbar__links ${isMenuOpen ? 'navbar__links--open' : ''}`}>
          {NAV_LINKS.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={`navbar__link ${activeId === id ? 'navbar__link--active' : ''}`}
                aria-current={activeId === id ? 'page' : undefined}
                onClick={() => setIsMenuOpen(false)}
              >
                <svg className="navbar__icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[id]} /></svg>
                {t(label)}
              </a>
            </li>
          ))}
          <li className="navbar__lang">
            <label className="navbar__lang-label">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
              </svg>
              <span className="visually-hidden">{t('language')}</span>
              <select
                className="navbar__lang-select"
                value={lang}
                onChange={(e) => {
                  if (isLangCode(e.target.value)) setLang(e.target.value)
                  setIsMenuOpen(false)
                }}
              >
                {LANGUAGES.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
              </select>
            </label>
          </li>
        </ul>

        <button
          type="button"
          className={`navbar__toggle ${isMenuOpen ? 'navbar__toggle--open' : ''}`}
          aria-label={isMenuOpen ? t('closeMenu') : t('openMenu')}
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>
      </nav>
    </header>
  )
}
