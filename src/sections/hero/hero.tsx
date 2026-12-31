import { Fragment, useEffect, useRef } from 'react'
import { useI18n } from '@/i18n/i18n'
import { emailLink } from '@/lib/email-link'
import { gsap, prefersReducedMotion, scrollToId } from '@/lib/motion'
import type { Portfolio } from '@/lib/types'
import { StackOrbit } from './stack-orbit'
import './hero.css'

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()

// Hindi and Kannada letters join up, so those words must not be split into letters.
const JOINED_SCRIPT = /[\u0900-\u0dff]/

export function Hero({ data }: { data: Portfolio }) {
  const { profile, resume } = data
  const { t } = useI18n()
  const root = useRef<HTMLElement>(null)
  const firstName = titleCase(profile.fullName.split(' ')[0])
  const portrait = data.images.hero ?? (profile.avatar ? { url: profile.avatar, alt: profile.avatarAlt ?? profile.fullName } : null)

  // Tools with a logo, core ones first.
  const stack = data.skillCategories.flatMap((c) => c.skills).filter((s) => s.icon)
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)).slice(0, 10)

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      // Page-load sequence: the greeting drops in from depth, then the portrait rises through the globe.
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .from('.hero__letter', { z: -400, rotateX: -90, opacity: 0, duration: 1.3, stagger: 0.035 })
        .from('.hero__reveal', { y: 24, opacity: 0, duration: 1, stagger: 0.1 }, '-=0.9')
        .from('.hero__portrait', { yPercent: 30, rotateX: 30, scale: 0.85, opacity: 0, duration: 1.6 }, '-=1')

      // Scroll: the greeting tilts back into the screen and the portrait sinks into the globe.
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.6 } })
        .to('.hero__title', { yPercent: -60, rotateX: 45, z: -200, opacity: 0, ease: 'none' }, 0)
        .to('.hero__actions', { yPercent: -80, opacity: 0, ease: 'none' }, 0)
        .to('.hero__portrait', { yPercent: 18, scale: 0.9, rotateX: 20, ease: 'none' }, 0)
    }, el)
    return () => ctx.revert()
  }, [])

  const line = (text: string, cls: string) => (
    <span className={`hero__line ${cls}`} aria-hidden="true">
      {text.split(' ').map((word, w) => (
        <Fragment key={w}>
          {w > 0 && ' '}
          <span className="hero__word">
            {(JOINED_SCRIPT.test(word) ? [word] : [...word]).map((ch, i) => <span key={i} className="hero__letter">{ch}</span>)}
          </span>
        </Fragment>
      ))}
    </span>
  )

  return (
    <section id="home" ref={root} className="hero" aria-labelledby="hero-title">
      <div className="hero__content">
        {profile.isOpenToWork && <p className="hero__open hero__reveal">{t('contactOpen')}</p>}
        <h1 id="hero-title" className="hero__title">
          <span className="visually-hidden">{`${t('heroGreeting')} ${firstName}. ${profile.headline ?? ''}`}</span>
          {line(`${t('heroGreeting')} ${firstName}.`, 'hero__line--greeting')}
          {profile.headline && line(profile.headline, 'hero__line--role')}
        </h1>

        <div className="hero__actions hero__reveal">
          {profile.email && <a className="button button--primary" {...emailLink(profile.email)}>{t('emailMe')}</a>}
          {resume?.url && <a className="button" href={resume.url} target="_blank" rel="noopener">{t('viewResume')}</a>}
          <button type="button" className="button" onClick={() => scrollToId('projects')}>{t('seeProjects')}</button>
        </div>
      </div>

      <div className="hero__stage">
        {portrait && (
          <div className={`hero__portrait${data.images.hero ? ' hero__portrait--cutout' : ''}`}>
            <img src={portrait.url} alt={portrait.alt} fetchPriority="high" />
          </div>
        )}
        <StackOrbit skills={stack} />
      </div>
    </section>
  )
}
