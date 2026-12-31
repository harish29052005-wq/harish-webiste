import { useEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion, runWhileVisible, ScrollTrigger } from '@/lib/motion'
import type { Skill } from '@/lib/types'
import { Portrait } from './portrait'

export interface SphereSkill extends Skill { group: number }

/** A short mark for a tool without a logo: its acronym (DBMS, S3, GPS) or its initials ("Operating Systems" is OS). */
const initials = (name: string) =>
  name.match(/\b[A-Z][A-Z0-9]{1,4}\b/)?.[0] ?? name.split(/[\s-]+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('').slice(0, 4)

function Tile({ skill, onSelect }: { skill: SphereSkill; onSelect: (group: number) => void }) {
  const [hasLogo, setHasLogo] = useState(!!skill.icon)
  return (
    <button type="button" className="sphere__tile" tabIndex={-1} onClick={() => onSelect(skill.group)}>
      <span className="sphere__face">
        {hasLogo
          ? <img src={`/icons/${skill.icon}.svg`} alt="" width={24} height={24} draggable={false} onError={() => setHasLogo(false)} />
          : initials(skill.name)}
      </span>
      <span className="sphere__name">{skill.name}</span>
    </button>
  )
}

/**
 * Every tool on a 3D sphere around the portrait. Drag to spin it. Choosing a group pulls its
 * tools into a ring and sends the rest out of view. The list beside it carries the same
 * content for assistive technology, so the sphere is hidden from it.
 */
export function SkillSphere({ skills, active, avatar, onSelect }: {
  skills: SphereSkill[]
  /** 0 shows every group. */
  active: number
  avatar: string | null
  onSelect: (group: number) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const shown = useRef(active)

  useEffect(() => { shown.current = active }, [active])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const isReduced = prefersReducedMotion()
    const tiles = gsap.utils.toArray<HTMLElement>('.sphere__tile', el)
    const golden = Math.PI * (3 - Math.sqrt(5))
    // Unit positions on the sphere, spread evenly.
    const home = tiles.map((_, i) => {
      const y = 1 - ((i + 0.5) / tiles.length) * 2
      const r = Math.sqrt(1 - y * y)
      return { x: Math.cos(i * golden) * r, y, z: Math.sin(i * golden) * r }
    })
    const now = home.map((v) => ({ ...v, opacity: 1 }))
    let yaw = 0, pitch = -0.2, spin = 0.25, spread = isReduced ? 1 : 0
    let drag: { x: number; y: number } | null = null
    let travelled = 0

    const target = (i: number) => {
      const group = shown.current
      if (group === 0) return { ...home[i], opacity: 1 }
      if (skills[i].group !== group) return { x: home[i].x * 2.4, y: home[i].y * 2.4, z: home[i].z * 2.4, opacity: 0 }
      const members = skills.reduce<number[]>((all, s, k) => (s.group === group ? [...all, k] : all), [])
      const at = members.indexOf(i)
      const rows = members.length > 8 ? 2 : 1
      const a = (at / members.length) * Math.PI * 2
      return { x: Math.cos(a), y: rows === 1 ? 0 : at % 2 ? 0.36 : -0.36, z: Math.sin(a), opacity: 1 }
    }

    const frame = (dt: number) => {
      const ease = isReduced ? 1 : 1 - Math.exp(-dt * 4)
      const radius = el.offsetWidth * 0.4 * spread
      if (!drag) {
        yaw += spin * dt
        spin += (0.25 - spin) * dt * 0.8
        pitch += ((shown.current ? -0.12 : -0.2) - pitch) * dt * 0.6
      }
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
      tiles.forEach((tile, i) => {
        const n = now[i], g = target(i)
        n.x += (g.x - n.x) * ease
        n.y += (g.y - n.y) * ease
        n.z += (g.z - n.z) * ease
        n.opacity += (g.opacity - n.opacity) * ease
        const x = n.x * cy + n.z * sy
        const z1 = n.z * cy - n.x * sy
        const y = n.y * cp - z1 * sp
        const z = z1 * cp + n.y * sp
        const near = (z + 1) / 2
        tile.style.transform = `translate(-50%, -50%) translate3d(${(x * radius).toFixed(1)}px, ${(y * radius).toFixed(1)}px, ${(z * radius).toFixed(1)}px) rotateY(${(x * 38).toFixed(1)}deg) rotateX(${(y * -30).toFixed(1)}deg)`
        const opacity = n.opacity * (0.12 + near * near * 0.95) * Math.min(1, spread * 1.4)
        tile.style.opacity = Math.min(1, opacity).toFixed(3)
        tile.style.setProperty('--near', near.toFixed(2))
        tile.style.visibility = opacity < 0.03 ? 'hidden' : 'visible'
      })
    }

    if (isReduced) {
      frame(0)
      return runWhileVisible(el, () => frame(0))
    }

    const onDown = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; travelled = 0 }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      travelled += Math.abs(dx) + Math.abs(dy)
      yaw += dx * 0.007
      spin = dx * 0.35
      if (e.pointerType === 'mouse') pitch = Math.max(-0.9, Math.min(0.9, pitch - dy * 0.005))
      drag = { x: e.clientX, y: e.clientY }
    }
    const onUp = () => { drag = null }
    // The end of a drag is not a click on whichever tile is under the pointer.
    const onClick = (e: MouseEvent) => { if (travelled > 8) e.stopPropagation() }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('click', onClick, true)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    // The sphere bursts open from the portrait as the section scrolls in.
    const trigger = ScrollTrigger.create({
      trigger: el, start: 'top 95%', end: 'top 45%', scrub: true,
      onUpdate: (self) => { spread = gsap.parseEase('power2.out')(self.progress) },
      onRefresh: (self) => { spread = gsap.parseEase('power2.out')(self.progress) },
    })
    const stop = runWhileVisible(el, frame)
    return () => {
      stop()
      trigger.kill()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('click', onClick, true)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [skills])

  return (
    <div ref={root} className="sphere" aria-hidden="true">
      <div className="sphere__world">
        <span className="sphere__ring" />
        <span className="sphere__ring sphere__ring--tilted" />
        <button type="button" className="sphere__core" tabIndex={-1} onClick={() => onSelect(0)}>
          <Portrait photo={avatar} />
        </button>
        {skills.map((s) => <Tile key={s.slug} skill={s} onSelect={onSelect} />)}
      </div>
    </div>
  )
}
