import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/i18n/i18n'
import type { UiKey } from '@/i18n/ui-strings'
import { gsap, prefersReducedMotion, setScrollLocked } from '@/lib/motion'
import { youtubeId } from '@/lib/use-portfolio'
import type { Portfolio, Project } from '@/lib/types'
import type { ModelType } from '@/world/models'
import { ModelAnchor } from '@/world/world-canvas'
import './projects.css'

const STATUS: Record<string, UiKey> = {
  completed: 'shipped', in_progress: 'inProgress', maintained: 'maintained', archived: 'archived', planned: 'planned',
}

/** What each project does, as a 3D model. A project without one shows its screen alone. */
const MODEL: Partial<Record<string, ModelType>> = {
  'digital-shelf': 'shelf', tradelink: 'marketplace', 'bus-tracking-system': 'bus',
  'file-sharing-hub': 'phones', velocity: 'gauge', 'sentiment-pro': 'feedback',
}

const screenOf = (p: Project) => {
  const id = youtubeId(p.video_url)
  return p.cover ?? (id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : '')
}

export function Projects({ data }: { data: Portfolio }) {
  const { t } = useI18n()
  const { projects } = data
  const root = useRef<HTMLElement>(null)
  const [open, setOpen] = useState<Project | null>(null)
  const github = data.socials.find((s) => s.platform === 'github')?.url

  // Each project is a scene of its own: its screen swings in from the side it stands on, squares up
  // to be read, and tips away as the next one arrives. The page itself always scrolls freely.
  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.scene', el).forEach((scene, i) => {
        const side = i % 2 ? 1 : -1
        const enter = { trigger: scene, start: 'top 92%', end: 'top 32%', scrub: 0.6 }
        gsap.fromTo(scene.querySelector('.scene__screen'),
          { rotateY: side * -70, z: -700, x: side * 160, opacity: 0 },
          { rotateY: side * -12, z: 0, x: 0, opacity: 1, ease: 'power1.out', scrollTrigger: enter })
        gsap.from(scene.querySelector('.scene__info')!.children, {
          rotateX: -70, y: 50, z: -160, opacity: 0, stagger: 0.12, ease: 'power1.out', scrollTrigger: enter,
        })
        gsap.to(scene, {
          rotateX: 22, z: -260, opacity: 0.15, transformOrigin: '50% 100%', ease: 'none',
          scrollTrigger: { trigger: scene, start: 'bottom 30%', end: 'bottom -10%', scrub: 0.4 },
        })
      })
    }, el)
    return () => ctx.revert()
  }, [projects.length])

  if (projects.length === 0) return null

  return (
    <section id="projects" ref={root} className="section" aria-labelledby="projects-title">
      <div className="section__inner">
        <div className="scenes__head">
          <div>
            <p className="path">~/projects</p>
            <h2 id="projects-title" className="section__title">{t('projectsTitle')}</h2>
          </div>
          {github && <a className="scenes__repos" href={github} target="_blank" rel="noopener">{t('allRepos')}</a>}
        </div>

        <ol className="scenes">
          {projects.map((p, i) => (
            <li key={p.slug} className="scene">
              <button type="button" className="scene__stage" onClick={() => setOpen(p)} aria-haspopup="dialog" aria-label={`${t('openProject')}: ${p.title}`}>
                {screenOf(p) && <span className="scene__screen"><img src={screenOf(p)} alt="" loading="lazy" /></span>}
                {MODEL[p.slug] && <ModelAnchor type={MODEL[p.slug]!} seed={i + 1} className="scene__model" />}
              </button>
              <ProjectInfo project={p} onOpen={() => setOpen(p)} />
            </li>
          ))}
        </ol>
      </div>
      {open && <ProjectDialog project={open} onClose={() => setOpen(null)} />}
    </section>
  )
}

function ProjectInfo({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const { t } = useI18n()
  return (
    <article className="scene__info">
      <p className="scene__status">{STATUS[project.status] ? t(STATUS[project.status]) : project.status}</p>
      <h3 className="scene__title">{project.title}</h3>
      {project.tagline && <p className="scene__tagline">{project.tagline}</p>}
      {project.description && <p className="scene__description">{project.description}</p>}
      <ul className="scene__stack" aria-label={t('builtWith')}>
        {project.techStack.slice(0, 5).map((s) => <li key={s}>{s}</li>)}
      </ul>
      <div className="scene__actions">
        <button type="button" className="button button--primary" onClick={onOpen} aria-haspopup="dialog">{t('openProject')}</button>
        {project.live_url && <a className="button" href={project.live_url} target="_blank" rel="noopener">{t('openLive')}</a>}
        {project.repo_url && <a className="button" href={project.repo_url} target="_blank" rel="noopener">{t('viewCode')}</a>}
      </div>
    </article>
  )
}

function ProjectDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const { t } = useI18n()
  const dialog = useRef<HTMLDialogElement>(null)
  const vid = youtubeId(project.video_url)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    d.showModal()
    setScrollLocked(true)
    if (!prefersReducedMotion()) {
      gsap.fromTo(d.querySelector('.project-dialog__panel'),
        { rotateX: -24, y: 80, scale: 0.92, opacity: 0 },
        { rotateX: 0, y: 0, scale: 1, opacity: 1, duration: 0.7, ease: 'expo.out' })
    }
    return () => setScrollLocked(false)
  }, [])

  const close = () => {
    const d = dialog.current
    if (!d || prefersReducedMotion()) return onClose()
    gsap.to(d.querySelector('.project-dialog__panel'), {
      rotateX: 18, y: 60, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: onClose,
    })
  }

  return (
    <dialog
      ref={dialog}
      className="project-dialog"
      data-lenis-prevent // let the wheel scroll the dialog while the page behind is locked
      aria-labelledby="project-dialog-title"
      onCancel={(e) => { e.preventDefault(); close() }}
      onClick={(e) => { if (e.target === e.currentTarget) close() }}
    >
      <div className="project-dialog__panel">
        <button type="button" className="project-dialog__close" onClick={close} aria-label={t('closeProject')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>

        {vid ? (
          <div className="project-dialog__video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${vid}?rel=0`}
              title={`${project.title} ${t('demoVideo')}`}
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              loading="lazy"
            />
          </div>
        ) : project.cover ? (
          <img className="project-dialog__cover" src={project.cover} alt="" />
        ) : null}

        <div className="project-dialog__body">
          <h3 id="project-dialog-title">{project.title}</h3>
          {project.tagline && <p className="project-dialog__tagline">{project.tagline}</p>}
          {project.description && <p className="project-dialog__description">{project.description}</p>}

          {project.techStack.length > 0 && (
            <ul className="project-dialog__stack" aria-label={t('builtWith')}>
              {project.techStack.map((t) => <li key={t}>{t}</li>)}
            </ul>
          )}

          <div className="project-dialog__links">
            {project.live_url && <a className="button button--primary" href={project.live_url} target="_blank" rel="noopener">{t('openLive')}</a>}
            {project.app_url && <a className="button" href={project.app_url} target="_blank" rel="noopener">{t('getApp')}</a>}
            {project.repo_url && <a className="button" href={project.repo_url} target="_blank" rel="noopener">{t('viewCode')}</a>}
            {project.video_url && <a className="button" href={project.video_url} target="_blank" rel="noopener">{t('watchYoutube')}</a>}
          </div>
        </div>
      </div>
    </dialog>
  )
}
