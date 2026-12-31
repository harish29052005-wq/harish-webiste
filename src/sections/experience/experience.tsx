import { useEffect, useRef } from 'react'
import { FlyImage } from '@/components/fly-image/fly-image'
import { useI18n } from '@/i18n/i18n'
import type { UiKey } from '@/i18n/ui-strings'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { Experience as Job, Portfolio } from '@/lib/types'
import { ModelAnchor } from '@/world/world-canvas'
import './experience.css'

const EMPLOYMENT: Record<string, UiKey> = {
  full_time: 'fullTime', part_time: 'partTime', internship: 'internship',
  contract: 'contract', freelance: 'freelance', volunteer: 'volunteer',
}
const WORK_MODE: Record<string, UiKey> = { onsite: 'onsite', remote: 'remote', hybrid: 'hybrid' }

const monthYear = (iso: string, lang: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang, { month: 'short', year: 'numeric', timeZone: 'UTC' })

function duration(job: Job, t: (k: UiKey) => string) {
  const [sy, sm] = job.start_date.split('-').map(Number)
  const end = job.end_date ? job.end_date.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1]
  const months = (end[0] - sy) * 12 + (end[1] - sm) + 1
  const years = Math.floor(months / 12)
  return years ? `${years} ${t('years')}${months % 12 ? ` ${months % 12} ${t('months')}` : ''}` : `${months} ${t('months')}`
}

export function Experience({ data }: { data: Portfolio }) {
  const { lang, t } = useI18n()
  const root = useRef<HTMLElement>(null)
  const jobs = data.experiences

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.job', el).forEach((job) => {
        // The panel rises out of the page in 3D, then its points slide in one by one.
        gsap.from(job, {
          rotateX: 28, z: -260, y: 80, opacity: 0, transformOrigin: '50% 100%', ease: 'none',
          scrollTrigger: { trigger: job, start: 'top 105%', end: 'top 72%', scrub: 0.7 },
        })
        gsap.from(job.querySelectorAll('.job__highlights li'), {
          x: 60, rotateY: -30, opacity: 0, stagger: 0.12, ease: 'none',
          scrollTrigger: { trigger: job, start: 'top 70%', end: 'center 55%', scrub: 0.6 },
        })
      })
    }, el)
    return () => ctx.revert()
  }, [jobs.length])

  if (jobs.length === 0) return null

  return (
    <section id="experience" ref={root} className="section experience" aria-labelledby="experience-title">
      <div className="section__inner experience__layout">
        <div>
          <p className="path">~/experience</p>
          <h2 id="experience-title" className="section__title">{t('experienceTitle')}</h2>
        </div>
        {data.images.experience
          ? <FlyImage image={data.images.experience} className="experience__image" />
          : <ModelAnchor type="bag" seed={8} className="experience__model" />}
      </div>

      <ol className="section__inner experience__list">
        {jobs.map((job, i) => (
          <li key={`${job.company}-${job.start_date}`} className="job panel">
            <div className="job__head">
              <h3 className="job__company">
                {job.company_url ? <a href={job.company_url} target="_blank" rel="noopener">{job.company}</a> : job.company}
              </h3>
              <p className="job__dates">
                <time dateTime={job.start_date}>{monthYear(job.start_date, lang)}</time>
                {` ${t('dateTo')} `}
                {job.end_date ? <time dateTime={job.end_date}>{monthYear(job.end_date, lang)}</time> : t('present')}
                <span className="job__duration">{duration(job, t)}</span>
              </p>
            </div>

            <div className="job__meta">
              <p className="job__role">{job.role}</p>
              <p className="job__type">
                {EMPLOYMENT[job.employment_type] ? t(EMPLOYMENT[job.employment_type]) : job.employment_type}
                {job.work_mode && WORK_MODE[job.work_mode] && `, ${t(WORK_MODE[job.work_mode])}`}
              </p>
              {job.location && <p className="job__location">{job.location}</p>}
            </div>
            {i === 0 && <ModelAnchor type="desk" seed={5} className="job__model" />}

            <div className="job__body">
              {job.summary && <p className="job__summary">{job.summary}</p>}
              {job.highlights.length > 0 && (
                <ul className="job__highlights">
                  {job.highlights.map((h) => <li key={h}>{h}</li>)}
                </ul>
              )}
              {job.document_url && (
                <a className="button job__document" href={job.document_url} target="_blank" rel="noopener">
                  {job.document_label ?? t('viewDocument')}
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
