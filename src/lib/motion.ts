import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let lenis: Lenis | null = null
/** Jumps to a section: a gentle start, a long soft landing, the same time however far it is. */
const GLIDE = { duration: 1.7, easing: (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2) }

/** Smooth scrolling driven by GSAP's ticker so ScrollTrigger and Lenis share one clock. */
export function startSmoothScroll() {
  if (lenis || prefersReducedMotion()) return () => {}
  lenis = new Lenis({
    lerp: 0.042, // a slow, weighty glide that still answers every notch
    wheelMultiplier: 0.55, // each notch travels about half as far, so sections pass calmly
    anchors: GLIDE, // CSS scroll-padding / scroll-margin already allow for the navbar
    autoRaf: false,
  })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}

export function scrollToId(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  if (lenis) {
    // Measured from the layout: scroll animations may be holding the section tilted or pushed back.
    let top = 0
    for (let el: HTMLElement | null = target; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop
    lenis.scrollTo(Math.max(0, top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)), GLIDE)
  }
  else target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

/** Calls `frame` every animation frame while the element is on screen. */
export function runWhileVisible(el: Element, frame: (dt: number, t: number) => void) {
  let raf = 0
  let last = 0
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    frame(Math.min(0.05, (now - last) / 1000), now / 1000)
    last = now
  }
  const io = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf)
    if (entry.isIntersecting) {
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }
  })
  io.observe(el)
  return () => {
    io.disconnect()
    cancelAnimationFrame(raf)
  }
}

/** Lenis must stop while a modal is open so the page underneath doesn't scroll. */
export function setScrollLocked(locked: boolean) {
  if (lenis) {
    if (locked) lenis.stop()
    else lenis.start()
  }
  document.documentElement.style.overflow = locked ? 'hidden' : ''
}
