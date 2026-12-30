import { useEffect, useRef } from 'react'
import { useI18n } from '@/i18n/i18n'
import type { UiKey } from '@/i18n/ui-strings'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { Achievement, Portfolio } from '@/lib/types'
import { ModelAnchor } from '@/world/world-canvas'
import './achievements.css'

const CATEGORY: Record<string, UiKey> = {
  award: 'award', certification: 'certification', hackathon: 'hackathon', competition: 'competition',
  publication: 'publication', scholarship: 'scholarship', open_source: 'openSource', other: 'milestone',
}

export function Achievements({ data }: { data: Portfolio }) {
  const { t } = useI18n()
  const root = useRef<HTMLElement>(null)
  const isCertificate = (a: Achievement) => a.category === 'certification'
  const lists = [
    { title: t('ranksTitle'), items: data.achievements.filter((a) => !isCertificate(a)) },
    { title: t('certificatesTitle'), items: data.achievements.filter(isCertificate) },
  ].filter((l) => l.items.length > 0)

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      // The list turns like a drum: rows roll up from below, lie flat to be read, then roll away at the top.
      gsap.utils.toArray<HTMLElement>('.win', el).forEach((row) => {
        gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: 0.5 } })
          .fromTo(row.firstElementChild, { rotateX: -88, z: -260, opacity: 0 }, { rotateX: 0, z: 0, opacity: 1, duration: 0.3 })
          .fromTo(row.firstElementChild, { rotateX: 0, z: 0, opacity: 1 }, { rotateX: 75, z: -200, opacity: 0, duration: 0.2, immediateRender: false }, 0.8)
      })
    }, el)
    return () => ctx.revert()
  }, [data.achievements.length])

  if (lists.length === 0) return null

  return (
    <section id="achievements" ref={root} className="section" aria-labelledby="achievements-title">
      <div className="section__inner">
        <div className="wins__head">
          <div>
            <p className="path">~/achievements</p>
            <h2 id="achievements-title" className="section__title">{t('recognitionTitle')}</h2>
          </div>
          <ModelAnchor type="trophy" seed={9} className="wins__model" />
        </div>

        {lists.map((list) => (
          <div key={list.title} className="wins__group">
            <h3 className="wins__title">{list.title}</h3>
            <ul className="wins">
              {list.items.map((a) => (
                <li key={a.title} className="win">
                  <div className={`win__row${a.position ? ' win__row--ranked' : ''}`}>
                    <p className="win__mark">
                      {a.position ?? (
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" /></svg>
                      )}
                    </p>
                    <div className="win__text">
                      <h4 className="win__name">{a.title}</h4>
                      {a.issuer && <p className="win__issuer">{a.issuer}</p>}
                      {a.credential_url && <a className="win__link" href={a.credential_url} target="_blank" rel="noopener">{t('viewCredential')}</a>}
                    </div>
                    <p className="win__kind">{t(CATEGORY[a.category] ?? 'milestone')}</p>
                    {a.achieved_on && <p className="win__year">{a.achieved_on.slice(0, 4)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
