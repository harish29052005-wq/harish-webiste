import { useEffect, useRef } from 'react'
import { useI18n } from '@/i18n/i18n'
import type { UiKey } from '@/i18n/ui-strings'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { Portfolio } from '@/lib/types'
import type { ModelType } from '@/world/models'
import { ModelAnchor } from '@/world/world-canvas'
import './education.css'

const stage = (i: number, total: number): UiKey => (i === 0 ? 'school' : i === total - 1 ? 'degree' : 'college')

/** What each stage was about: SSLC textbooks at school, the lab in PUC science, security operations in the degree. */
const model = (i: number, total: number): ModelType => (i === 0 ? 'textbooks' : i === total - 1 ? 'soc' : 'chemistry')

/** A short badge for the degree: "SSLC", "PUC" from "Pre-University (PUC)", "B.E" from "B.E in CSE (AIML)". */
function mark(degree: string) {
  const first = degree.split(' ')[0]
  if (first.length <= 5) return first
  return degree.match(/\(([^)]+)\)/)?.[1] ?? first.slice(0, 4)
}

export function Education({ data }: { data: Portfolio }) {
  const { t } = useI18n()
  const root = useRef<HTMLElement>(null)
  // Listed oldest first: school, then PU college, then engineering.
  const stops = data.education

  // Light runs down the line as you scroll; each milestone flies out of the depth to meet it.
  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.journey__stop', el).forEach((stop) => {
        gsap.from(stop.querySelector('.journey__card'), {
          rotateY: -55, z: -800, x: 180, opacity: 0, ease: 'power1.out',
          scrollTrigger: { trigger: stop, start: 'top 95%', end: 'top 45%', scrub: 0.6 },
        })
        gsap.from(stop.querySelector('.journey__fill'), {
          scaleY: 0, ease: 'none', scrollTrigger: { trigger: stop, start: 'top 60%', end: 'bottom 60%', scrub: 0.3 },
        })
        gsap.from(stop.querySelector('.journey__year'), {
          scale: 0.6, backgroundColor: '#0b1833', color: '#93a7cc', ease: 'none',
          scrollTrigger: { trigger: stop, start: 'center 78%', end: 'center 60%', scrub: 0.3 },
        })
      })
    }, el)
    return () => ctx.revert()
  }, [stops.length])

  if (stops.length === 0) return null

  return (
    <section id="education" ref={root} className="section" aria-labelledby="education-title">
      <div className="section__inner">
        <p className="path">~/education</p>
        <h2 id="education-title" className="section__title">{t('educationTitle')}</h2>

        <ol className="journey">
          {stops.map((stop, i) => (
            <li key={stop.institution} className="journey__stop">
              <ModelAnchor type={model(i, stops.length)} seed={i + 1} className="journey__model" />
              <div className="journey__line" aria-hidden="true">
                <span className="journey__fill" />
                <span className="journey__year">{stop.end_year}</span>
              </div>
              <article className="journey__card panel">
                <p className="journey__meta">
                  <span>{t(stage(i, stops.length))}</span>
                  <span>{stop.start_year ? `${stop.start_year} – ${stop.end_year}` : stop.end_year}{stop.is_ongoing ? ` ${t('ongoing')}` : ''}</span>
                </p>
                <p className="journey__mark" aria-hidden="true">{mark(stop.degree)}</p>
                <h3 className="journey__institution">{stop.institution}</h3>
                <p className="journey__degree">{stop.degree}{stop.field ? `, ${stop.field}` : ''}</p>
                {stop.score && <p className="journey__score">{stop.score}</p>}
                {stop.note && <p className="journey__note">{stop.note}</p>}
                {stop.location && <p className="journey__place">{stop.location}</p>}
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
