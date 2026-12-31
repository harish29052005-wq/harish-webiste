// One fixed, transparent WebGL layer for the whole page. Each `[data-model]` element in the
// DOM is an anchor: its 3D model is drawn over the anchor's box and turns as it scrolls by.
import { Group, MathUtils, Mesh, PerspectiveCamera, Scene, WebGLRenderer, type Texture } from 'three'
import type { Model } from './kit'
import { createModel, type ModelType } from './models'
import { lightStudio, prepare } from './studio'

const FOV = 35
const CAMERA_Z = 12
// This looks good from every side, so it turns all the way round. The rest have a front and only sway.
const SPINS = new Set<ModelType>(['cipher'])
// Carousels move their own parts and stay square to the reader.
const WIDE = new Set<ModelType>(['distros', 'languages'])

interface Anchor {
  pivot: Group
  model: Model
  type: ModelType
  seed: number
  isVisible: boolean
  /** Its shaders are compiled, so drawing it costs nothing extra. */
  isPrepared: boolean
  /** 0 to 1: grows in once prepared, in case the reader got there first. */
  shown: number
}

export function createWorld(canvas: HTMLCanvasElement, isReduced: boolean) {
  const isNarrow = window.matchMedia('(max-width: 899px)').matches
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
  }, { rootMargin: '15% 0px' })

  // Models are built (and their files downloaded) as they come within a screen or so of the reader,
  // one per frame, so opening the page never stalls on all of them at once.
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
  }, { rootMargin: '130% 0px' })
  function build(el: HTMLElement) {
    const type = el.dataset.model as ModelType
    const seed = Number(el.dataset.seed ?? 1)
    const model = createModel(type, seed)
    const pivot = new Group()
    pivot.add(model.group)
    pivot.visible = false
    scene.add(pivot)
    const anchor: Anchor = { pivot, model, type, seed, isVisible: false, isPrepared: false, shown: 0 }
    anchors.set(el, anchor)
    observer.observe(el)
    warmUp(pivot, model)
      .catch((e: unknown) => console.warn(`3D model ${type} not prepared:`, e))
      .finally(() => {
        anchor.isPrepared = true
        pivot.visible = anchor.isVisible
        el.dataset.state = 'ready'
      })
  }

  // Shaders and textures reach the graphics card while the model is still off screen, one texture per
  // frame, so nothing hitches when it scrolls into view.
  const uploads: Texture[] = []
  async function warmUp(pivot: Group, model: Model) {
    await model.ready
    if (!pivot.parent) return
    const textures = new Set<Texture>()
    pivot.traverse((o) => {
      if (!(o instanceof Mesh)) return
      for (const material of [o.material].flat()) for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) textures.add(value as Texture)
    })
    uploads.push(...textures)
    await prepare(renderer, pivot, camera, scene)
  }

  // Sections remount (language switch, data refresh): keep anchors in step with the DOM.
  function sync() {
    const found = new Set(document.querySelectorAll<HTMLElement>('[data-model]'))
    for (const [el, a] of anchors) {
      if (found.has(el)) continue
      scene.remove(a.pivot)
      a.model.dispose()
      observer.unobserve(el)
      anchors.delete(el)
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
  let height = 0
  let wasDrawing = false
  let last = performance.now()
  let raf = 0

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const t = isReduced ? 0 : now / 1000
    const texture = uploads.shift()
    if (texture) renderer.initTexture(texture)
    else {
      const next = queue.shift()
      if (next?.isConnected) build(next)
    }

    if (window.innerWidth !== width || window.innerHeight !== height) {
      width = window.innerWidth
      height = window.innerHeight
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      // The shadow covers the whole screen and no more, so its detail stays fine.
      const halfHeight = CAMERA_Z * Math.tan(MathUtils.degToRad(FOV / 2)) * 1.15
      const halfWidth = halfHeight * camera.aspect
      Object.assign(shadow.camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight, near: 1, far: 30 })
      shadow.camera.updateProjectionMatrix()
    }

    const worldPerPx = (2 * CAMERA_Z * Math.tan(MathUtils.degToRad(FOV / 2))) / height
    let isDrawing = false
    for (const [el, a] of anchors) {
      if (!a.pivot.visible) continue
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
        -(cy - height / 2) * worldPerPx + Math.sin(t * 0.9 + a.seed) * size * 0.08,
        0,
      )
      a.pivot.scale.setScalar(size * (0.35 + 0.65 * enter) * MathUtils.smoothstep(a.shown, 0, 1))
      if (WIDE.has(a.type)) {
        a.pivot.rotation.set(0.12 + pointerY * 0.08, pointerX * 0.12, 0)
      } else {
        const turn = (1 - enter) * -2.4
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
    if (isDrawing || wasDrawing) renderer.render(scene, camera)
    wasDrawing = isDrawing
  }
  raf = requestAnimationFrame(frame)

  return {
    dispose() {
      cancelAnimationFrame(raf)
      mutations.disconnect()
      observer.disconnect()
      approach.disconnect()
      window.removeEventListener('pointermove', onPointer)
      for (const a of anchors.values()) a.model.dispose()
      studio.dispose()
      renderer.dispose()
    },
  }
}
