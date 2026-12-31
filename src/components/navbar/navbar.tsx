import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useI18n } from '@/i18n/i18n'
import { Picture } from '@/components/handoff/handoff'
import { setScrollLocked } from '@/lib/motion'
import { useGlide } from '@/lib/use-glide'
import { LanguageMenu } from './language-menu'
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

/** `pageLang` is the language the sections are showing, which follows the chosen one once it has loaded. */
export function Navbar({ name, avatar, pageLang }: { name: string; avatar?: string | null; pageLang: string }) {
  const { lang, t } = useI18n()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [activeId, setActiveId] = useState<string>(NAV_LINKS[0].id)

  const links = useRef<HTMLUListElement>(null)

  // One highlight glides along the bar (computers only; the phone menu marks its link in place). It previews
  // the link under the pointer, then goes home to the section being read.
  const [previewId, setPreviewId] = useState<string | null>(null)
  const litId = previewId ?? activeId
  useGlide(links, '.navbar__link--active', `${litId} ${lang}`)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > SCROLL_THRESHOLD)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Highlight the link of whichever section is in the middle of the viewport. After a click the highlight goes
  // straight there and waits, instead of stopping at every section the page passes on the way.
  const headingFor = useRef<string | null>(null)
  useEffect(() => {
    const sections = NAV_LINKS.flatMap(({ id }) => document.getElementById(id) ?? [])
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting || (headingFor.current && headingFor.current !== target.id)) continue
          headingFor.current = null
          setActiveId(target.id)
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((section) => observer.observe(section))
    // The reader takes over before the page has arrived.
    const onTakeOver = () => {
      if (!headingFor.current) return
      headingFor.current = null
      const middle = window.innerHeight / 2
      const current = sections.find((s) => { const box = s.getBoundingClientRect(); return box.top <= middle && box.bottom > middle })
      if (current) setActiveId(current.id)
    }
    window.addEventListener('wheel', onTakeOver, { passive: true })
    window.addEventListener('touchmove', onTakeOver, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('wheel', onTakeOver)
      window.removeEventListener('touchmove', onTakeOver)
    }
  }, [pageLang]) // sections remount when the page changes language

  const goTo = (id: string) => {
    headingFor.current = id
    setActiveId(id)
    setIsMenuOpen(false)
  }

  // Close the mobile menu if the viewport grows to desktop (rotation, resize).
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY)
    const onChange = (e: MediaQueryListEvent) => e.matches && setIsMenuOpen(false)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    setScrollLocked(isMenuOpen)
    const onKey = (e: KeyboardEvent) => {
      // Escape closes the language menu first, if that is open.
      if (e.key === 'Escape' && !document.querySelector(':popover-open')) setIsMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isMenuOpen])

  return (
    <header
      className={`navbar ${isScrolled ? 'navbar--scrolled' : ''} ${isMenuOpen ? 'navbar--menu-open' : ''}`}
    >
      <div className="navbar__scrim" onClick={() => setIsMenuOpen(false)} />
      <nav className="navbar__inner" aria-label="Main">
        <a href="#home" className="navbar__logo" onClick={() => goTo('home')}>
          {avatar && <Picture className="navbar__avatar" src={avatar} width={34} height={34} />}
          <span className="navbar__name">{name}</span>
        </a>

        <ul ref={links} id="navbar-links" data-lenis-prevent className={`navbar__links ${isMenuOpen ? 'navbar__links--open' : ''}`} onPointerLeave={() => setPreviewId(null)}>
          {NAV_LINKS.map(({ id, label }, i) => (
            <li key={id} style={{ '--i': i } as CSSProperties}>
              <a
                href={`#${id}`}
                className={`navbar__link ${litId === id ? 'navbar__link--active' : ''}`}
                aria-current={activeId === id ? 'page' : undefined}
                onClick={() => goTo(id)}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPreviewId(id) }}
                onFocus={(e) => { if (e.target.matches(':focus-visible')) setPreviewId(id) }}
                onBlur={() => setPreviewId(null)}
              >
                <svg className="navbar__icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[id]} /></svg>
                {t(label)}
              </a>
            </li>
          ))}
          <li className="navbar__lang" style={{ '--i': NAV_LINKS.length } as CSSProperties} onPointerEnter={() => setPreviewId(null)}>
            <LanguageMenu onChosen={() => setIsMenuOpen(false)} />
          </li>
        </ul>

        <button
          type="button"
          className={`navbar__toggle ${isMenuOpen ? 'navbar__toggle--open' : ''}`}
          aria-label={isMenuOpen ? t('closeMenu') : t('openMenu')}
          aria-expanded={isMenuOpen}
          aria-controls="navbar-links"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>
      </nav>
    </header>
  )
}
