import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useI18n } from '@/i18n/i18n'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { Portfolio } from '@/lib/types'
import { useGlide } from '@/lib/use-glide'
import { SkillSphere } from './skill-sphere'
import './skills.css'

/** Longer lists stop here until the visitor asks for the rest. */
const SHOWN = 10

export function Skills({ data }: { data: Portfolio }) {
  const { t } = useI18n()
  // "All" comes first and is selected by default; visitors can narrow to one group.
  const groups = data.skillCategories.filter((c) => c.skills.length > 0)
  const categories = [
    { slug: 'all', name: t('allSkills'), description: null, skills: groups.flatMap((c) => c.skills) },
    ...groups,
  ]
  const [active, setActive] = useState(0)
  const [isExpanded, setExpanded] = useState(false)
  const root = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const shownTab = useRef(0)
  const tabs = useRef<HTMLDivElement>(null)
  useGlide(tabs, '[aria-pressed="true"]', String(active))
  const more = useRef<HTMLButtonElement>(null)

  // Switching groups flips the panel's chips over in 3D, one after another.
  useEffect(() => {
    const p = panel.current
    if (!p || prefersReducedMotion() || shownTab.current === active) return
    shownTab.current = active
    gsap.fromTo(p.querySelectorAll('.skills__chip'), { rotateX: -90, opacity: 0 }, {
      rotateX: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.6)', stagger: 0.02,
    })
  }, [active])

  const select = (group: number) => {
    setActive(group)
    setExpanded(false)
  }

  const toggle = () => {
    flushSync(() => setExpanded(!isExpanded))
    // The list just got shorter above the button: keep the button where the reader can see it.
    if (isExpanded) more.current?.scrollIntoView({ block: 'center' })
    else if (panel.current && !prefersReducedMotion()) {
      gsap.fromTo([...panel.current.querySelectorAll('.skills__chip')].slice(SHOWN), { rotateX: -90, opacity: 0 }, {
        rotateX: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.6)', stagger: 0.02,
      })
    }
  }

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('.skills__card', {
        rotateY: -25, z: -200, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.skills__card', start: 'top 90%', end: 'top 55%', scrub: 0.7 },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  const current = categories[active]
  // Stable list for the sphere: each tool knows which group it belongs to.
  const [sphere] = useState(() => groups.flatMap((c, i) => c.skills.map((s) => ({ ...s, group: i + 1 }))))

  return (
    <section id="skills" ref={root} className="section skills" aria-labelledby="skills-title">
      <div className="section__inner">
        <div className="skills__head">
          <p className="path">~/skills</p>
          <h2 id="skills-title" className="section__title">{t('expertiseTitle')}</h2>
        </div>

        <div className="skills__layout">
          <div className="skills__hub">
            <SkillSphere skills={sphere} active={active} avatar={data.profile.avatar} onSelect={select} />
          </div>

          <div className="skills__side">
            <div ref={tabs} className="skills__groups" role="group" aria-label={t('skillGroups')}>
              {categories.map((c, i) => (
                <button
                  key={c.slug}
                  type="button"
                  className="skills__group"
                  aria-pressed={i === active}
                  onClick={() => select(i)}
                >
                  <span className="skills__group-name">{c.name}</span>
                  <span className="skills__group-count">{c.skills.length} {t('tools')}</span>
                </button>
              ))}
            </div>

            <div ref={panel} className="skills__card panel" aria-live="polite">
              <p className="skills__card-head">
                <span className="skills__card-title">{current.name}</span>
                <span className="skills__card-count">{current.skills.length} {t('tools')}</span>
              </p>
              {current.description && <p className="skills__description">{current.description}</p>}
              <ul className="skills__chips">
                {(isExpanded ? current.skills : current.skills.slice(0, SHOWN)).map((s) => (
                  <li key={s.slug} className="skills__chip">
                    {s.icon ? (
                      <img src={`/icons/${s.icon}.svg`} alt="" loading="lazy" width={18} height={18}
                        onError={(e) => { e.currentTarget.hidden = true }} />
                    ) : (
                      <span className="skills__chip-dot" aria-hidden="true" />
                    )}
                    {s.name}
                  </li>
                ))}
              </ul>
              {current.skills.length > SHOWN && (
                <button ref={more} type="button" className="skills__more" aria-expanded={isExpanded} onClick={toggle}>
                  {isExpanded ? t('showLess') : `${t('showMore')} (${current.skills.length - SHOWN})`}
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
