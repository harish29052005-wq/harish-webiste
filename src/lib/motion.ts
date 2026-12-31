import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis, { type VirtualScrollData } from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A phone or tablet: the finger drives the page. */
export const hasTouchScroll = () => window.matchMedia('(pointer: coarse)').matches

const SETTLED_MS = 140
/** Tells whether the page is being scrolled or touched right now, so heavy work can wait for a pause. */
export function watchScroll() {
  let last = -Infinity
  let isHeld = false
  const mark = () => { last = performance.now() }
  const hold = () => { isHeld = true }
  const release = () => { isHeld = false; mark() }
  const options = { passive: true, capture: true }
  const events: [string, () => void][] = [['scroll', mark], ['touchstart', hold], ['touchend', release], ['touchcancel', release]]
  events.forEach(([name, handler]) => window.addEventListener(name, handler, options))
  return {
    isMoving: () => isHeld || performance.now() - last < SETTLED_MS,
    stop: () => events.forEach(([name, handler]) => window.removeEventListener(name, handler, options)),
  }
}

let lenis: Lenis | null = null
/** Jumps to a section: a gentle start, a long soft landing, the same time however far it is. */
const GLIDE = { duration: 1.7, easing: (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2) }

/** How quickly the page settles after a finger lifts: lower is slower and longer. */
const TOUCH_LERP = 0.045
const FINGER_MEMORY_MS = 100
/** Carries the page on at the finger's own speed when it lifts, the same on every screen (Lenis counts per frame). */
function glideAfterTouch() {
  let moves: { at: number; by: number }[] = []
  return ({ deltaY, event }: VirtualScrollData) => {
    const now = performance.now()
    if (event.type === 'touchstart') moves = []
    if (event.type === 'touchmove') moves.push({ at: now, by: deltaY })
    if (event.type !== 'touchend') return true
    const recent = moves.filter((move) => now - move.at < FINGER_MEMORY_MS)
    moves = []
    const isInside = (event.target as Element | null)?.closest?.('[data-lenis-prevent]')
    if (recent.length < 2 || isInside || !lenis?.options.syncTouch || lenis.isStopped) return true
    const speed = recent.reduce((sum, move) => sum + move.by, 0) / Math.max(16, now - recent[0].at) // px per ms
    const distance = (speed * 1000) / (TOUCH_LERP * 60)
    queueMicrotask(() => lenis?.scrollTo(lenis.targetScroll + distance, { lerp: TOUCH_LERP, programmatic: false }))
    return true
  }
}

/** Smooth scrolling driven by GSAP's ticker so ScrollTrigger and Lenis share one clock. */
export function startSmoothScroll() {
  if (lenis || prefersReducedMotion()) return () => {}
  lenis = new Lenis({
    lerp: 0.042, // a slow, weighty glide that still answers every notch
    wheelMultiplier: 0.55, // each notch travels about half as far, so sections pass calmly
    // The page stays under the finger, then glides on slowly after it lifts.
    syncTouch: hasTouchScroll(),
    syncTouchLerp: TOUCH_LERP,
    touchInertiaExponent: 0, // replaced by our own
    virtualScroll: glideAfterTouch(),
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

/** For phones too slow to draw every frame in time: the browser's own scrolling stays fluid there. */
export function switchToNativeTouch() {
  if (lenis) lenis.options.syncTouch = false
}

export function scrollToId(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  // Measured from the layout: scroll animations may be holding the section tilted or pushed back.
  let top = 0
  for (let el: HTMLElement | null = target; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop
  top = Math.max(0, top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))
  if (lenis) lenis.scrollTo(top, GLIDE)
  else window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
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
