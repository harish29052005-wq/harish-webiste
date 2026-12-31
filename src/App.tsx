import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Intro } from '@/components/intro/intro'
import { Mood } from '@/components/mood/mood'
import { Navbar } from '@/components/navbar/navbar'
import { useI18n } from '@/i18n/i18n'
import { gsap, prefersReducedMotion, ScrollTrigger, startSmoothScroll } from '@/lib/motion'
import { portfolio } from '@/data/portfolio'
import type { Portfolio } from '@/lib/types'
import { usePortfolio } from '@/lib/use-portfolio'
import { About } from '@/sections/about/about'
import { Achievements } from '@/sections/achievements/achievements'
import { Contact } from '@/sections/contact/contact'
import { Education } from '@/sections/education/education'
import { Experience } from '@/sections/experience/experience'
import { Focus } from '@/sections/focus/focus'
import { Hero } from '@/sections/hero/hero'
import { Projects } from '@/sections/projects/projects'
import { Skills } from '@/sections/skills/skills'
import { fetchFirstScreen, fetchWorld } from '@/world/fetch-world'
import { Backdrop, ModelAnchor, WorldCanvas } from '@/world/world-canvas'

/** The opening waits for the first screen and the first 3D models, but lets the reader in by this time after the page was asked for. */
const OPEN_BY_MS = 8000

function App() {
  const { lang } = useI18n()
  const page = usePortfolio()
  const scrollBeforeSwitch = useRef(0)
  // The opening plays once per visit. The 3D layers are made behind it, and the page mounts
  // as the name zooms away, so the hero's entrance follows on.
  const [intro, setIntro] = useState<'writing' | 'written' | 'leaving' | 'over'>(() => (prefersReducedMotion() ? 'over' : 'writing'))
  const isIntroDone = intro === 'leaving' || intro === 'over'
  const isPageShown = page !== null && isIntroDone
  const onIntroWritten = useCallback(() => setIntro('written'), [])
  const [isMade, setIsMade] = useState(false)
  const onMade = useCallback(() => setIsMade(true), [])
  const [isFirstScreenIn, setIsFirstScreenIn] = useState(false)
  const [isLate, setIsLate] = useState(false)
  const onIntroLeave = useCallback(() => setIntro('leaving'), [])

  useEffect(() => startSmoothScroll(), [])
  useEffect(() => {
    const picture = portfolio.images.hero?.url ?? portfolio.profile.avatar
    fetchFirstScreen(picture).then(() => setIsFirstScreenIn(true))
    fetchWorld().catch(() => {})
  }, [])
  useEffect(() => {
    if (intro !== 'written') return
    const timer = setTimeout(() => setIsLate(true), OPEN_BY_MS - performance.now())
    return () => clearTimeout(timer)
  }, [intro])

  // Pictures wait until the first screen is settled, then all load before the reader reaches them.
  useEffect(() => {
    if (!isPageShown) return
    const timer = setTimeout(() => {
      document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
        img.loading = 'eager'
        img.decode().catch(() => {})
      })
    }, 200)
    return () => clearTimeout(timer)
  }, [page, isPageShown])

  // Panels catch the light under the cursor (see .panel in index.css).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const panel = (e.target as Element).closest?.<HTMLElement>('.panel')
      if (!panel) return
      const box = panel.getBoundingClientRect()
      panel.style.setProperty('--mx', `${e.clientX - box.left}px`)
      panel.style.setProperty('--my', `${e.clientY - box.top}px`)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  // Sections remount per language (so every animation re-measures the new text);
  // keep the reader at the same place on the page.
  useLayoutEffect(() => {
    scrollBeforeSwitch.current = window.scrollY
  }, [lang])

  // Pinned sections depend on exact positions: re-measure once fonts settle, and again
  // whenever the page height changes (images, icons and thumbnails load in later).
  useEffect(() => {
    if (!isPageShown) return
    document.fonts.ready.then(() => {
      ScrollTrigger.refresh()
      if (scrollBeforeSwitch.current) window.scrollTo(0, scrollBeforeSwitch.current)
    })
    let timer = 0
    let lastHeight = document.body.scrollHeight
    const ro = new ResizeObserver(() => {
      if (Math.abs(document.body.scrollHeight - lastHeight) < 2) return
      lastHeight = document.body.scrollHeight
      clearTimeout(timer)
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200)
    })
    ro.observe(document.body)
    return () => {
      ro.disconnect()
      clearTimeout(timer)
    }
  }, [page, isPageShown])

  // Every section heading swings up out of the page in 3D as it arrives.
  useEffect(() => {
    if (!isPageShown || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('main .section__title').forEach((title) => {
        gsap.from(title, {
          rotateX: -75, z: -260, yPercent: 40, opacity: 0, transformOrigin: '50% 100%', transformPerspective: 900, ease: 'none',
          scrollTrigger: { trigger: title, start: 'top 98%', end: 'top 62%', scrub: 0.6 },
        })
      })
    })
    return () => ctx.revert()
  }, [page, isPageShown])

  return (
    <>
      {intro !== 'over' && <Intro isReady={page !== null && ((isMade && isFirstScreenIn) || isLate)} onWritten={onIntroWritten} onLeave={onIntroLeave} onEnd={() => setIntro('over')} />}
      <Backdrop isTurn={isMade || isLate} />
      <WorldCanvas onReady={onMade} />
      {isPageShown && <Page data={page.data} lang={page.lang} />}
    </>
  )
}

function Page({ data, lang }: { data: Portfolio; lang: string }) {
  return (
    <>
      <Mood lang={lang} />
      <Navbar name={data.profile.fullName} avatar={data.profile.avatar} pageLang={lang} />
      <main key={lang}>
        <Hero data={data} />
        <About data={data} />
        <ModelAnchor type="distros" className="model-wide" />
        <Skills data={data} />
        <ModelAnchor type="languages" className="model-wide model-wide--spread" />
        <Projects data={data} />
        <Experience data={data} />
        <Achievements data={data} />
        <Focus />
        <Education data={data} />
        <Contact data={data} />
      </main>
    </>
  )
}

export default App
