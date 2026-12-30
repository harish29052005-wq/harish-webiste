import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/i18n/i18n'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { Portfolio } from '@/lib/types'
import { SkillSphere } from './skill-sphere'
import './skills.css'

export function Skills({ data }: { data: Portfolio }) {
  const { t } = useI18n()
  // "All" comes first and is selected by default; visitors can narrow to one group.
  const groups = data.skillCategories.filter((c) => c.skills.length > 0)
  const categories = [
    { slug: 'all', name: t('allSkills'), description: null, skills: groups.flatMap((c) => c.skills) },
    ...groups,
  ]
  const [active, setActive] = useState(0)
  const root = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const shownTab = useRef(0)

  // Switching groups flips the panel's chips over in 3D, one after another.
  useEffect(() => {
    const p = panel.current
    if (!p || prefersReducedMotion() || shownTab.current === active) return
    shownTab.current = active
    gsap.fromTo(p.querySelectorAll('.skills__chip'), { rotateX: -90, opacity: 0 }, {
      rotateX: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.6)', stagger: 0.02,
    })
  }, [active])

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
          <p className="section__lede">{t('expertiseLede')}</p>
        </div>

        <div className="skills__layout">
          <div className="skills__hub">
            <SkillSphere skills={sphere} active={active} avatar={data.profile.avatar} onSelect={setActive} />
            <p className="skills__hint">{t('spinHint')}</p>
          </div>

          <div className="skills__side">
            <div className="skills__groups" role="group" aria-label={t('skillGroups')}>
              {categories.map((c, i) => (
                <button
                  key={c.slug}
                  type="button"
                  className="skills__group"
                  aria-pressed={i === active}
                  onClick={() => setActive(i)}
                >
                  <span className="skills__group-name">{c.name}</span>
                  <span className="skills__group-count">{c.skills.length} {t('tools')}</span>
                </button>
              ))}
            </div>

            <div ref={panel} className="skills__card" aria-live="polite">
              <p className="skills__card-head">
                <span className="skills__card-title">{current.name}</span>
                <span className="skills__card-count">{current.skills.length} {t('tools')}</span>
              </p>
              {current.description && <p className="skills__description">{current.description}</p>}
              <ul className="skills__chips">
                {current.skills.map((s) => (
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
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
