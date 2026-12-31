import { useEffect, useRef, useState } from 'react'
import { FlyImage } from '@/components/fly-image/fly-image'
import { useI18n } from '@/i18n/i18n'
import { emailLink } from '@/lib/email-link'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import type { Portfolio } from '@/lib/types'
import { ModelAnchor } from '@/world/world-canvas'
import { LinkIcon } from './link-icon'
import './contact.css'

const YEAR = new Date().getFullYear()

const PLATFORM: Record<string, string> = {
  github: 'GitHub', linkedin: 'LinkedIn', instagram: 'Instagram', twitter: 'X', x: 'X',
  leetcode: 'LeetCode', youtube: 'YouTube', website: 'Website',
}

export function Contact({ data }: { data: Portfolio }) {
  const { profile, socials, resume } = data
  const { t } = useI18n()
  const root = useRef<HTMLElement>(null)
  const [isCopied, setIsCopied] = useState(false)

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      // The card swings open toward the reader like a door.
      gsap.from('.contact__card', {
        rotateY: -38, rotateX: 18, z: -500, y: 120, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 25%', scrub: 0.8 },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  const copyEmail = async () => {
    if (!profile.email) return
    try {
      await navigator.clipboard.writeText(profile.email)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }

  return (
    <section id="contact" ref={root} className="contact" aria-labelledby="contact-title">
      <div className="contact__inner">
        <div className="contact__card panel">
          <div className="contact__body">
            <p className="path">~/contact</p>
            <h2 id="contact-title" className="contact__title">{t('contactTitle')}</h2>
            <p className="contact__lede">{t('contactOpen')}</p>

            {profile.email && (
              <div className="contact__actions">
                <a className="button button--primary" {...emailLink(profile.email)}>{t('emailMe')}</a>
                <button type="button" className="button" onClick={copyEmail}>{isCopied ? t('copied') : profile.email}</button>
                <span className="visually-hidden" aria-live="polite">{isCopied ? t('emailCopied') : ''}</span>
              </div>
            )}

            <ul className="contact__links">
              {socials.filter((s) => s.platform !== 'email').map((s) => (
                <li key={s.url}>
                  <a className="button" href={s.url} target="_blank" rel="noopener">
                    <LinkIcon name={s.platform} />{s.label ?? PLATFORM[s.platform] ?? s.platform}
                  </a>
                </li>
              ))}
              {resume?.url && (
                <li>
                  <a className="button" href={resume.url} target="_blank" rel="noopener"><LinkIcon name="resume" />{t('resumePdf')}</a>
                </li>
              )}
            </ul>
          </div>
          <ModelAnchor type="envelope" seed={11} className="contact__model" />
        </div>
      </div>

      <FlyImage image={data.images.contact} className="contact__image" />

      <footer className="contact__footer">
        <p>{profile.fullName}, {YEAR}</p>
        {profile.location && <p>{profile.location}</p>}
      </footer>
    </section>
  )
}
