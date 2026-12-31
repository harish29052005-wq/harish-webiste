import { useEffect, useRef } from 'react'
import { portfolio } from '@/data/portfolio'
import { useI18n } from '@/i18n/i18n'
import type { UiKey } from '@/i18n/ui-strings'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { Achievement, Portfolio } from '@/lib/types'
import type { ModelType } from '@/world/models'
import { ModelAnchor } from '@/world/world-canvas'
import './achievements.css'

const CATEGORY: Record<string, UiKey> = {
  award: 'award', certification: 'certification', hackathon: 'hackathon', competition: 'competition',
  publication: 'publication', scholarship: 'scholarship', open_source: 'openSource', other: 'milestone',
}

/** Medals for the first three ranks. Each model appears once on the page. */
const AWARDS = (() => {
  const used = new Set<ModelType>()
  return portfolio.achievements.map((a): ModelType | null => {
    if (a.category === 'certification') return null
    const rank = a.position?.match(/^[123](?=st|nd|rd)/)?.[0]
    const model = `medal${rank}` as ModelType
    if (!rank || used.has(model)) return null
    used.add(model)
    return model
  })
})()

export function Achievements({ data }: { data: Portfolio }) {
  const { t } = useI18n()
  const root = useRef<HTMLElement>(null)
  // Translated entries keep the order of the source, which is what tells a rank apart.
  const entries = data.achievements.map((a, i) => ({ ...a, model: AWARDS[i] }))
  const ranks = entries.filter((a) => a.category !== 'certification')
  const certificates = entries.filter((a) => a.category === 'certification')

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      // Awards drop in on their ribbons, one after another, turning to face the reader.
      gsap.utils.toArray<HTMLElement>('.award', el).forEach((award, i) => {
        gsap.from(award, {
          yPercent: -45, rotateX: -75, rotateZ: i % 2 ? 7 : -7, opacity: 0, transformOrigin: '50% 0%', ease: 'back.out(1.3)',
          scrollTrigger: { trigger: '.awards', start: `top ${96 - i * 8}%`, end: `top ${50 - i * 8}%`, scrub: 0.8 },
        })
      })
      // Certificates lie in one pile, then get dealt out to their places.
      const cards = gsap.utils.toArray<HTMLElement>('.certificate', el)
      const pile = el.querySelector<HTMLElement>('.certificates')
      if (pile && cards.length) {
        gsap.from(cards, {
          x: (_, card: HTMLElement) => (pile.offsetWidth - card.offsetWidth) / 2 - card.offsetLeft,
          y: (_, card: HTMLElement) => (pile.offsetHeight - card.offsetHeight) / 2 - card.offsetTop,
          rotateZ: (i) => (i - 1.5) * 9, rotateY: 40, z: (i) => i * 30, scale: 0.8, ease: 'power2.out', stagger: 0.08,
          scrollTrigger: { trigger: pile, start: 'top 92%', end: 'top 40%', scrub: 0.8, invalidateOnRefresh: true },
        })
        gsap.from(pile, { opacity: 0, scrollTrigger: { trigger: pile, start: 'top 100%', end: 'top 85%', scrub: true } })
      }
    }, el)
    return () => ctx.revert()
  }, [data.achievements.length])

  if (entries.length === 0) return null

  const link = (a: Achievement) => a.credential_url
    && <a className="achievements__link" href={a.credential_url} target="_blank" rel="noopener">{t('viewCredential')}</a>

  return (
    <section id="achievements" ref={root} className="section" aria-labelledby="achievements-title">
      <div className="section__inner">
        <div className="achievements__head">
          <div>
            <p className="path">~/achievements</p>
            <h2 id="achievements-title" className="section__title">{t('recognitionTitle')}</h2>
          </div>
          <ModelAnchor type="trophy" seed={9} className="achievements__trophy" />
        </div>

        {ranks.length > 0 && (
          <>
            <h3 className="achievements__title">{t('ranksTitle')}</h3>
            <ul className="awards">
              {ranks.map((a, i) => (
                <li key={a.title} className="award panel">
                  {a.model && <ModelAnchor type={a.model} seed={i + 2} className="award__model" />}
                  <div className="award__text">
                    <p className="award__rank">{a.position ?? t(CATEGORY[a.category] ?? 'milestone')}</p>
                    <h4 className="award__name">{a.title}</h4>
                    <p className="award__issuer">{a.issuer}{a.achieved_on && <time dateTime={a.achieved_on}>{a.achieved_on.slice(0, 4)}</time>}</p>
                    {link(a)}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {certificates.length > 0 && (
          <div className="achievements__learned">
            <div>
              <h3 className="achievements__title">{t('certificatesTitle')}</h3>
              <ModelAnchor type="diploma" seed={6} className="achievements__diploma" />
            </div>
            <ul className="certificates">
              {certificates.map((a) => (
                <li key={a.title} className="certificate panel">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" /></svg>
                  <h4 className="certificate__name">{a.title}</h4>
                  {a.issuer && <p>{a.issuer}</p>}
                  {a.achieved_on && <p className="certificate__year">{a.achieved_on.slice(0, 4)}</p>}
                  {link(a)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
