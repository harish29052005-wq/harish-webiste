import { useEffect, useRef } from 'react'
import { useI18n } from '@/i18n/i18n'
import type { UiKey } from '@/i18n/ui-strings'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { ModelType } from '@/world/models'
import { ModelAnchor } from '@/world/world-canvas'
import './focus.css'

const FIELDS: { model: ModelType; name: UiKey; text: UiKey }[] = [
  { model: 'firewall', name: 'cyberSecurity', text: 'cyberSecurityText' },
  { model: 'phishing', name: 'phishing', text: 'phishingText' },
  { model: 'cipher', name: 'encryption', text: 'encryptionText' },
  { model: 'bug', name: 'bugHunting', text: 'bugHuntingText' },
]

/** What Harish is studying next, each field shown through one object. */
export function Focus() {
  const { t } = useI18n()
  const root = useRef<HTMLElement>(null)

  // The panels arrive folded against each other like a map, and open out flat.
  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const media = gsap.matchMedia(el)
    media.add('(min-width: 1000px)', () => {
      const panels = gsap.utils.toArray<HTMLElement>('.focus__panel')
      gsap.timeline({ defaults: { ease: 'power1.out' }, scrollTrigger: { trigger: '.focus__panels', start: 'top 95%', end: 'top 30%', scrub: 0.7 } })
        .from(panels, {
          rotateY: (i) => (i % 2 ? -82 : 82),
          xPercent: (i) => (1.5 - i) * 78,
          transformOrigin: (i) => (i % 2 ? '100% 50%' : '0% 50%'),
        }, 0)
        .from(panels, { opacity: 0, duration: 0.15 }, 0)
        .from('.focus__text', { opacity: 0, y: 30, stagger: 0.05, duration: 0.25 }, 0.3)
    })
    media.add('(max-width: 999px)', () => {
      gsap.utils.toArray<HTMLElement>('.focus__panel').forEach((panel, i) => {
        gsap.from(panel, {
          rotateX: -80, transformOrigin: '50% 0%', opacity: 0, ease: 'none',
          scrollTrigger: { trigger: panel, start: `top ${100 - (i % 2) * 6}%`, end: 'top 66%', scrub: 0.5 },
        })
      })
    })
    return () => media.revert()
  }, [])

  return (
    <section id="focus" ref={root} className="section focus" aria-labelledby="focus-title">
      <div className="section__inner">
        <h2 id="focus-title" className="section__title">{t('focusTitle')}</h2>
        <p className="section__lede">{t('focusLede')}</p>
        <ul className="focus__panels">
          {FIELDS.map(({ model, name, text }, i) => (
            <li key={model} className="focus__panel panel">
              <ModelAnchor type={model} seed={i + 1} className="focus__model" />
              <div className="focus__text">
                <h3 className="focus__name">{t(name)}</h3>
                <p>{t(text)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
