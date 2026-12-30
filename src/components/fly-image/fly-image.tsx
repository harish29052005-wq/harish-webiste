import { useEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '@/lib/motion'
import './fly-image.css'

interface Props {
  image?: { url: string; alt: string }
  className?: string
  /** Hero image flies in on load instead of on scroll-enter. */
  isHero?: boolean
}

/** A generated image that flies out of depth as it scrolls in, then past the viewer as it leaves. */
export function FlyImage({ image, className = '', isHero = false }: Props) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el || !image || prefersReducedMotion()) return
    const img = el.querySelector('img')
    const ctx = gsap.context(() => {
      if (isHero) {
        gsap.from(img, { z: -900, rotateY: -40, rotateX: 18, opacity: 0, duration: 2, ease: 'expo.out', delay: 0.4 })
      } else {
        gsap.fromTo(img, { z: -700, rotateY: -35, rotateX: 15, opacity: 0 }, {
          z: 0, rotateY: 0, rotateX: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'center 60%', scrub: 0.8 },
        })
      }
      gsap.to(img, {
        z: 260, rotateY: 22, rotateX: -10, opacity: 0, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: el, start: isHero ? 'top top' : 'center 30%', end: 'bottom top', scrub: 0.8 },
      })
    }, el)

    // The image turns toward the pointer.
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      gsap.to(el, {
        rotateY: ((e.clientX - r.left) / r.width - 0.5) * 16,
        rotateX: -((e.clientY - r.top) / r.height - 0.5) * 16,
        duration: 0.8, ease: 'power3.out',
      })
    }
    const onLeave = () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: 1, ease: 'elastic.out(1, 0.5)' })
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      ctx.revert()
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [image, isHero])

  if (!image) return null
  return (
    <div className={`fly-image ${className}`}>
      <div ref={root} className="fly-image__tilt">
        <img src={image.url} alt={image.alt} loading={isHero ? 'eager' : 'lazy'} />
      </div>
    </div>
  )
}
