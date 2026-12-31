// One transparent WebGL layer for the whole page, fixed to the screen (or carried by the page on touch screens). Each `[data-model]` element in the
// DOM is an anchor: its 3D model is drawn over the anchor's box and turns as it scrolls by.
import { Group, MathUtils, Mesh, PerspectiveCamera, Scene, WebGLRenderer, type Texture } from 'three'
import { gsap, hasTouchScroll, switchToNativeTouch, watchScroll } from '@/lib/motion'
import type { Model } from './kit'
import { MONO, SANS } from './kit'
import { createModel, PAGE_MODELS, type ModelType } from './models'
import { countFrame, lightStudio, onSlow, prepare, reportModelsMade } from './studio'

const FOV = 35
const CAMERA_Z = 12
/** How far past each edge of the screen the in-page canvas reaches, in screens (world.css). */
const OVERSCAN = 0.3
/** Models are built between scrolls, but one the reader is about to meet never waits longer than this. */
const PATIENCE_MS = 250
/** The page opens once this many are made, in reading order: those of the first screens, with the heaviest among them. The rest are ready before anyone gets that far. */
const OPEN_WITH = 7
/** Time given to building in one frame: more during the opening, when little is moving. */
const BUILD_MS = 8
const OPENING_BUILD_MS = 28
// This looks good from every side, so it turns all the way round. The rest have a front and only sway.
const SPINS = new Set<ModelType>(['cipher'])
// Carousels move their own parts and stay square to the reader.
const WIDE = new Set<ModelType>(['distros', 'languages'])

interface Made {
  pivot: Group
  model: Model
  type: ModelType
  /** Settles once it has been drawn (out of sight), so drawing it costs nothing extra. */
  prepared: Promise<void>
}

interface Anchor extends Made {
  seed: number
  isVisible: boolean
  isPrepared: boolean
  /** 0 to 1: grows in once prepared, in case the reader got there first. */
  shown: number
}

export function createWorld(canvas: HTMLCanvasElement, isReduced: boolean) {
  const isNarrow = window.matchMedia('(max-width: 899px)').matches
  // Where the browser scrolls by touch itself, scripts hear of it late: models in a fixed canvas would trail behind the text.
  const isInPage = hasTouchScroll()
  canvas.classList.toggle('world--in-page', isInPage)
  const overscan = isInPage ? OVERSCAN : 0
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isNarrow ? 1.5 : 1.75))
  const scene = new Scene()
  const studio = lightStudio(renderer, scene)
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100)
  camera.position.z = CAMERA_Z

  // Parts shade each other: folds, gaps and overhangs read as real depth.
  renderer.shadowMap.enabled = !isNarrow
  const { shadow } = studio.key
  studio.key.castShadow = !isNarrow
  shadow.mapSize.set(2048, 2048)
  shadow.radius = 3
  shadow.normalBias = 0.012

  const anchors = new Map<HTMLElement, Anchor>()
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const a = anchors.get(e.target as HTMLElement)
      if (!a) continue
      a.isVisible = e.isIntersecting
      a.pivot.visible = a.isVisible && a.isPrepared
    }
  }, { rootMargin: isInPage ? '35% 0px' : '15% 0px' })

  // Every model is made ahead, during the opening and in pauses after it. One the reader is approaching jumps the queue.
  const queue: HTMLElement[] = []
  const waiting = new Set<HTMLElement>()
  const approach = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      const el = e.target as HTMLElement
      approach.unobserve(el)
      waiting.delete(el)
      queue.push(el)
      el.dataset.state = 'loading' // shows its skeleton (world.css)
    }
  }, { rootMargin: isInPage ? '320% 0px' : '250% 0px' })

  const ahead = [...PAGE_MODELS]
  const stock = new Map<ModelType, Made>()
  let preparing = 0
  const awaited = new Set(PAGE_MODELS.slice(0, OPEN_WITH))
  let isOpening = true
  let settle = () => {}
  const ready = new Promise<void>((resolve) => { settle = resolve })
  function make(type: ModelType, seed: number): Made {
    const model = createModel(type, seed)
    const pivot = new Group()
    pivot.add(model.group)
    pivot.visible = false
    scene.add(pivot)
    preparing++
    const prepared = warmUp(pivot, model, awaited.has(type))
      .catch((e: unknown) => console.warn(`3D model ${type} not prepared:`, e))
      .finally(() => {
        preparing--
        if (!awaited.delete(type) || awaited.size > 0) return
        isOpening = false
        settle()
      })
    return { pivot, model, type, prepared }
  }
  function discard(made: Made) {
    scene.remove(made.pivot)
    made.model.dispose()
  }

  function place(el: HTMLElement) {
    const type = el.dataset.model as ModelType
    const seed = Number(el.dataset.seed ?? 1)
    const made = stock.get(type) ?? make(type, seed)
    stock.delete(type)
    const anchor: Anchor = { ...made, seed, isVisible: false, isPrepared: false, shown: 0 }
    anchors.set(el, anchor)
    observer.observe(el)
    made.prepared.then(() => {
      if (anchors.get(el) !== anchor) return
      anchor.isPrepared = true
      // Only one the reader is already waiting for grows out of its ring; the rest are simply there.
      if (!anchor.isVisible) anchor.shown = 1
      anchor.pivot.visible = anchor.isVisible
      el.dataset.state = 'ready'
    })
  }

  /** Models already made take their places at once: that costs nothing, even in the middle of a scroll. */
  function placeStock() {
    if (stock.size === 0) return
    for (const el of [...queue, ...waiting]) {
      if (!stock.has(el.dataset.model as ModelType)) continue
      approach.unobserve(el)
      waiting.delete(el)
      if (queue.includes(el)) queue.splice(queue.indexOf(el), 1)
      place(el)
    }
  }

  // Shaders, textures and shapes all reach the graphics card while the model is still out of sight:
  // one texture per frame, then a first drawing too small to see.
  const uploads: Texture[] = []
  const debuts: { pivot: Group; done: () => void }[] = []
  async function warmUp(pivot: Group, model: Model, isFirst: boolean) {
    await model.ready
    // The first screens' shaders have the graphics card to themselves.
    if (!isFirst) await ready
    if (!pivot.parent) return
    const textures = new Set<Texture>()
    pivot.traverse((o) => {
      if (!(o instanceof Mesh)) return
      for (const material of [o.material].flat()) for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) textures.add(value as Texture)
    })
    uploads.push(...textures)
    await prepare(renderer, pivot, camera, scene, isFirst)
    await new Promise<void>((done) => debuts.push({ pivot, done }))
  }

  // Several models carry writing: it must be drawn in the page's fonts, not in what stands in for them.
  let hasFonts = false
  const fonts = [`600 1em ${SANS}`, `600 1em ${MONO}`, '800 1em "Mona Sans Variable"'].map((font) => document.fonts.load(font))
  Promise.race([Promise.allSettled(fonts), new Promise((late) => setTimeout(late, 3000))]).then(() => { hasFonts = true })

  /** Does a little loading work. Returns whether there was any. */
  function work(now: number, isPaused: boolean) {
    if (!hasFonts) return true
    const budget = isOpening ? OPENING_BUILD_MS : BUILD_MS
    let isBusy = false
    do {
      const texture = uploads.shift()
      const next = texture ? undefined : queue.shift()
      if (texture) renderer.initTexture(texture)
      else if (next) {
        if (next.isConnected) place(next)
      } else {
        const type = ahead.shift()
        if (!type) break
        if (stock.has(type) || [...anchors.values()].some((a) => a.type === type)) continue
        stock.set(type, make(type, 1))
      }
      isBusy = true
    } while (isPaused && performance.now() - now < budget)
    return isBusy
  }

  // Sections remount (language switch, data refresh): keep anchors in step with the DOM.
  function sync() {
    const found = new Set(document.querySelectorAll<HTMLElement>('[data-model]'))
    for (const [el, a] of anchors) {
      if (found.has(el)) continue
      observer.unobserve(el)
      anchors.delete(el)
      a.pivot.visible = false
      if (stock.has(a.type)) discard(a)
      else stock.set(a.type, a)
    }
    for (const el of waiting) {
      if (found.has(el)) continue
      approach.unobserve(el)
      waiting.delete(el)
    }
    for (const el of found) {
      if (anchors.has(el) || waiting.has(el) || queue.includes(el)) continue
      waiting.add(el)
      approach.observe(el)
    }
  }
  let syncQueued = false
  const mutations = new MutationObserver(() => {
    if (syncQueued) return
    syncQueued = true
    requestAnimationFrame(() => { syncQueued = false; sync() })
  })
  mutations.observe(document.body, { childList: true, subtree: true })
  sync()

  let pointerX = 0
  let pointerY = 0
  const onPointer = (e: PointerEvent) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1
    pointerY = (e.clientY / window.innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', onPointer, { passive: true })

  let width = 0
  let tall = 0 // the canvas
  let height = 0 // the screen
  let wasDrawing = false
  let last = performance.now()
  let lastWork = last
  const scroll = watchScroll()
  let isAllMade = false

  let ratio = renderer.getPixelRatio()
  const stopPace = onSlow((slowness) => {
    if (slowness === 2) renderer.setPixelRatio(ratio *= 0.8)
    if (slowness === 3) switchToNativeTouch()
  })

  function frame() {
    const now = performance.now()
    const gap = now - last
    const dt = Math.min(0.05, gap / 1000)
    last = now
    const t = isReduced ? 0 : now / 1000
    const isPaused = !scroll.isMoving()
    let isLoading = false
    if (isPaused || now - lastWork > PATIENCE_MS) {
      lastWork = now
      isLoading = work(now, isPaused)
    }
    placeStock()
    const debut = debuts.splice(0, isOpening ? 6 : 1)
    if (!isLoading && !debut.length && ahead.length + queue.length + preparing === 0) {
      if (!isAllMade) {
        isAllMade = true
        reportModelsMade()
      }
      countFrame(gap)
    }

    if (canvas.clientWidth !== width || canvas.clientHeight !== tall) {
      width = canvas.clientWidth
      tall = canvas.clientHeight
      height = tall / (1 + 2 * overscan)
      renderer.setSize(width, tall, false)
      camera.aspect = width / tall
      camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(FOV / 2)) * (tall / height)))
      camera.updateProjectionMatrix()
      // The shadow covers the whole screen and no more, so its detail stays fine.
      const halfHeight = CAMERA_Z * Math.tan(MathUtils.degToRad(camera.fov / 2)) * 1.15
      const halfWidth = halfHeight * camera.aspect
      Object.assign(shadow.camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight, near: 1, far: 30 })
      shadow.camera.updateProjectionMatrix()
    }

    const worldPerPx = (2 * CAMERA_Z * Math.tan(MathUtils.degToRad(FOV / 2))) / height
    const canvasTop = isInPage ? Math.round(window.scrollY - overscan * height) : 0
    const middle = tall / 2 + (isInPage ? canvasTop - window.scrollY : 0) // of the canvas, on the screen
    let isDrawing = debut.length > 0
    for (const { pivot } of debut) {
      pivot.position.set(0, 0, 0)
      pivot.scale.setScalar(1e-4)
      pivot.visible = true
    }
    for (const [el, a] of anchors) {
      if (!a.pivot.visible || !a.isPrepared) continue
      isDrawing = true
      a.shown = isReduced ? 1 : Math.min(1, a.shown + dt * 2.5)
      const r = el.getBoundingClientRect()
      const cy = r.top + r.height / 2
      // 0 when the anchor enters at the bottom of the screen, 1 when it leaves at the top.
      const p = MathUtils.clamp(1 - cy / height, -0.3, 1.3)
      const size = (Math.min(r.width, r.height) / 2) * worldPerPx
      const enter = isReduced ? 1 : MathUtils.smoothstep(p, -0.05, 0.4)

      a.pivot.position.set(
        (r.left + r.width / 2 - width / 2) * worldPerPx,
        -(cy - middle) * worldPerPx + Math.sin(t * 0.9 + a.seed) * size * 0.08,
        0,
      )
      a.pivot.scale.setScalar(size * (0.8 + 0.2 * enter) * MathUtils.smoothstep(a.shown, 0, 1))
      if (WIDE.has(a.type)) {
        a.pivot.rotation.set(0.12 + pointerY * 0.08, pointerX * 0.12, 0)
      } else {
        const turn = (1 - enter) * -1.2
        const yaw = SPINS.has(a.type) ? t * 0.3 + p * Math.PI * 1.2 : Math.sin(t * 0.5 + a.seed) * 0.35 + (p - 0.5) * 0.8
        a.pivot.rotation.set(
          (isReduced ? 0 : (0.5 - p) * 0.5) + pointerY * 0.12,
          yaw + turn + pointerX * 0.3,
          Math.sin(t * 0.6 + a.seed) * 0.05,
        )
      }
      a.model.update?.(dt, t, p, r.width / r.height)
    }
    // Draw while anything is on screen, plus one frame to clear the last model away.
    if (isDrawing || wasDrawing) {
      if (isInPage) canvas.style.transform = `translate3d(0, ${canvasTop}px, 0)`
      renderer.render(scene, camera)
    }
    wasDrawing = isDrawing
    for (const { pivot, done } of debut) {
      pivot.visible = false
      done()
    }
  }
  // On the same clock as the scrolling and after it, so models and page always move in the same frame.
  gsap.ticker.add(frame)

  return {
    /** Settles once the first screens' models are made. */
    ready,
    dispose() {
      gsap.ticker.remove(frame)
      stopPace()
      scroll.stop()
      mutations.disconnect()
      observer.disconnect()
      approach.disconnect()
      window.removeEventListener('pointermove', onPointer)
      for (const made of [...anchors.values(), ...stock.values()]) made.model.dispose()
      studio.dispose()
      renderer.dispose()
    },
  }
}
