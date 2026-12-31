import { useEffect, useRef } from 'react'
import { prefersReducedMotion, runWhileVisible, scrollToId } from '@/lib/motion'
import type { Skill } from '@/lib/types'

const TILT = -0.1 // slope of the orbit across the portrait

/** "Google Cloud Platform (GCP)" is too long for a tile in motion: the full name is in its tooltip. */
const shortName = (name: string) => name.replace(/ \(.*| \/ .*| & (Vanilla|Vite).*/, '')

/** The tools behind the work, circling the portrait: in front of it, then behind. */
export function StackOrbit({ skills }: { skills: Skill[] }) {
  const root = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const items = [...el.children] as HTMLElement[]
    let angle = 0
    let grow = 0
    let isPaused = false
    const place = () => {
      const rx = Math.min(el.offsetWidth * 0.44, 540)
      // Scrolling away flings the orbit outwards.
      const away = Math.min(1, window.scrollY / window.innerHeight)
      const spread = grow * (1 + away * 0.9)
      items.forEach((item, i) => {
        const a = angle + (i / items.length) * Math.PI * 2
        const x = Math.cos(a) * rx * spread
        const depth = Math.sin(a) // 1 nearest the reader, -1 furthest
        const y = depth * rx * 0.16 * spread + x * TILT
        item.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(0.8 + depth * 0.22).toFixed(3)})`
        item.style.opacity = ((0.62 + depth * 0.38) * grow * (1 - away)).toFixed(3)
        item.style.zIndex = depth > 0 ? '3' : '1'
      })
    }
    if (prefersReducedMotion()) {
      grow = 1
      place()
      return
    }
    const setPaused = (e: Event) => { isPaused = e.type === 'pointerover' || e.type === 'focusin' }
    const events = ['pointerover', 'pointerout', 'focusin', 'focusout']
    events.forEach((name) => el.addEventListener(name, setPaused))
    const stop = runWhileVisible(el, (dt) => {
      grow += (1 - grow) * Math.min(1, dt * 1.6)
      if (!isPaused) angle += dt * 0.22
      place()
    })
    return () => {
      stop()
      events.forEach((name) => el.removeEventListener(name, setPaused))
    }
  }, [skills.length])

  return (
    <ul ref={root} className="orbit">
      {skills.map((s) => (
        <li key={s.slug} className="orbit__item">
          <button type="button" onClick={() => scrollToId('skills')} title={s.name}>
            <img src={`/icons/${s.icon}.svg`} alt="" width={20} height={20}
              onError={(e) => { e.currentTarget.hidden = true }} />
            <span>{shortName(s.name)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
