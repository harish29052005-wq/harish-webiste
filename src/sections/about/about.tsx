import { Fragment, useEffect, useRef } from 'react'
import { useI18n } from '@/i18n/i18n'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { Portfolio } from '@/lib/types'
import { ModelAnchor } from '@/world/world-canvas'
import './about.css'

export function About({ data }: { data: Portfolio }) {
  const { profile, stats, resume } = data
  const { t } = useI18n()
  const root = useRef<HTMLElement>(null)
  const aboutStats = stats.filter((s) => s.placement === 'about')
  const words = t('aboutStatement').split(' ')

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      // The statement assembles out of the depth, word by word, as the reader reaches it.
      gsap.from('.about__word', {
        opacity: 0, z: -500, rotateX: -80, y: 50, ease: 'none', stagger: 0.06,
        scrollTrigger: { trigger: '.about__statement', start: 'top 88%', end: 'bottom 55%', scrub: 0.6 },
      })
      gsap.from('.about__stat', {
        y: 40, rotateX: -60, opacity: 0, stagger: 0.08, ease: 'none',
        scrollTrigger: { trigger: '.about__stats', start: 'top 92%', end: 'top 65%', scrub: true },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <section id="about" ref={root} className="section" aria-labelledby="about-title">
      <div className="section__inner about">
        <div className="about__lead">
          <p className="path">~/about</p>
          <h2 id="about-title" className="about__statement">
            {words.map((word, i) => <Fragment key={i}><span className="about__word">{word}</span>{' '}</Fragment>)}
          </h2>
        </div>
        <ModelAnchor type="hacker" seed={3} className="about__hacker" />

        <div className="about__bio">
          {profile.bio.map((para) => <p key={para}>{para}</p>)}
          {resume?.url && (
            <a className="button button--primary about__resume" href={resume.url} target="_blank" rel="noopener">{t('viewResume')}</a>
          )}
        </div>
        <ModelAnchor type="terminal" seed={4} className="about__terminal" />

        {aboutStats.length > 0 && (
          <dl className="about__stats">
            {aboutStats.map((s) => (
              <div key={s.label} className="about__stat">
                <dd>{s.value}</dd>
                <dt>{s.label}</dt>
              </div>
            ))}
          </dl>
        )}

        <ModelAnchor type="languages" className="about__languages" />
      </div>
    </section>
  )
}
