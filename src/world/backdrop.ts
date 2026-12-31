// The page's backdrop: one continuous 3D world behind every section. The Earth at night greets
// the visitor; scrolling flies the camera down past solid 3D logos of tools and Linux distributions
// and a few security machines, through falling light and streaming code tokens.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Fog, Group, PerspectiveCamera, Points, PointsMaterial, Scene,
  Sprite, SpriteMaterial, WebGLRenderer,
} from 'three'
import { gsap, watchScroll } from '@/lib/motion'
import { rack, radar } from './devops-models'
import { COLORS, type Model } from './kit'
import { logo } from './logo-models'
import type { LogoName } from './logo-paths'
import { database, globe } from './models'
import { key as accessKey, shield } from './security-models'
import { lightStudio, modelsMade, onSlow, prepare } from './studio'

const TOKENS = [
  '</>', '{ }', 'sudo', 'git push', '0x7F', 'SHA-256', 'async', 'SELECT *', '#!/bin/bash', 'TLS 1.3', 'nmap -sV',
  'def main():', '=>', 'AES-256', 'ssh', 'import torch', 'return', 'npm run build', '127.0.0.1', 'chmod 600',
  'fetch()', 'JWT', 'O(log n)', 'docker run', '0101', 'curl -I', 'firewall', 'malloc()',
]
// Each appears once on the page, and none of them is used in a section.
const sign = (name: LogoName) => () => logo(name)
const MACHINES: ((seed: number) => Model)[] = [
  sign('react'), sign('kubernetes'), shield, sign('nodedotjs'), sign('gentoo'), radar, sign('mongodb'), sign('git'), accessKey,
  sign('cloudflare'), sign('alpinelinux'), database, sign('pytorch'), sign('googlecloud'), rack, sign('fastapi'), sign('popos'), sign('firebase'), sign('zorin'),
]
/** World units the camera descends per screen-height of page scrolled. */
const STEP = 14
const CAMERA_Z = 26
/** Width of the text column in px: --max-width in index.css. */
const COLUMN = 1240

function tokenSprite(text: string, color: string) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const font = '500 56px "Geist Mono Variable", ui-monospace, monospace'
  ctx.font = font
  canvas.width = Math.ceil(ctx.measureText(text).width) + 24
  canvas.height = 80
  ctx.font = font
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 12, 42)
  const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }))
  sprite.scale.set(canvas.width / 80, 1, 1)
  return sprite
}

/** Point sizes are in world units and ignore object scale, so scale them with the model. */
function scalePoints(root: Group, factor: number) {
  root.traverse((o) => { if (o instanceof Points) (o.material as PointsMaterial).size *= factor })
}

export function createBackdrop(canvas: HTMLCanvasElement) {
  const isNarrow = window.matchMedia('(max-width: 899px)').matches
  const renderer = new WebGLRenderer({ canvas, antialias: !isNarrow, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isNarrow ? 1.25 : 1.5))
  renderer.setClearColor(COLORS.navy)

  const scene = new Scene()
  scene.fog = new Fog(COLORS.navy, 18, 70)
  const studio = lightStudio(renderer, scene)

  const camera = new PerspectiveCamera(50, 1, 0.1, 200)
  const disposables: { dispose(): void }[] = []
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x)
  const models: Model[] = []

  // ------------------------------------------------------------ the globe, behind the hero portrait
  const hub = globe(isNarrow)
  models.push(hub)
  hub.group.scale.setScalar(isNarrow ? 6 : 9.5)
  hub.group.position.set(0, isNarrow ? -1 : -3.4, 0)
  scalePoints(hub.group, isNarrow ? 5 : 7)
  scene.add(hub.group)

  // ------------------------------------------------------------ the machines (built per page height)
  const fleet = new Group()
  scene.add(fleet)
  let builtPages = 0
  /** Machines still to be made: one per frame, between swipes, so the page never stalls on all of them. */
  let orders: (() => void)[] = []
  function buildFleet(pages: number) {
    if (Math.abs(pages - builtPages) < 0.5) return
    builtPages = pages
    for (const m of models.splice(1)) m.dispose()
    fleet.clear()
    const count = Math.min(MACHINES.length, Math.ceil(pages * 0.75))
    const aspect = canvas.clientWidth / canvas.clientHeight
    // Machines live in the margins beside the text column (max-width in index.css), at any depth.
    const margin = Math.max(0.09, 1 - COLUMN / window.innerWidth)
    const edgeAt = (z: number) => Math.tan((25 * Math.PI) / 180) * (CAMERA_Z - 8 - z) * aspect
    orders = Array.from({ length: count }, (_, k) => () => {
      const side = k % 2 ? 1 : -1
      const r = Math.sin(k * 91.7) * 0.5 + 0.5
      const machine = MACHINES[k](k + 1)
      models.push(machine)
      const z = isNarrow ? -34 - r * 8 : -8 - r * 16
      const half = edgeAt(z)
      machine.group.position.set(side * half * (1 - margin * 0.42), -STEP * (2 + (k / count) * (pages - 1.7)), z)
      machine.group.scale.setScalar(half * margin * (isNarrow ? 1.3 : 0.36))
      machine.group.userData.face = side * -0.5 // turned toward the page
      machine.group.visible = false
      fleet.add(machine.group)
      // Drawn only once its shaders are compiled, so scrolling to it never waits for the graphics driver.
      prepare(renderer, machine.group, camera, scene).then(() => { machine.group.userData.isPrepared = true }, console.warn)
    })
  }

  // ------------------------------------------------------------ falling light ("data rain") down the sides
  const RAIN = isNarrow ? 500 : 1400
  const rain = new Float32Array(RAIN * 3)
  const rainSpeed = new Float32Array(RAIN)
  const rainGeo = track(new BufferGeometry())
  rainGeo.setAttribute('position', new BufferAttribute(rain, 3))
  scene.add(new Points(rainGeo, track(new PointsMaterial({ color: new Color(0x6f9dff), size: 0.09, transparent: true, opacity: 0.7, blending: AdditiveBlending, depthWrite: false }))))
  for (let i = 0; i < RAIN; i++) {
    const col = i % 40
    rain[i * 3] = (Math.sin(col * 12.9898) * 0.5) * (isNarrow ? 28 : 80)
    rain[i * 3 + 1] = Math.random() * 30
    rain[i * 3 + 2] = -14 - (col * 7) % 40
    rainSpeed[i] = 1 + (col % 5) * 0.6
  }

  // ------------------------------------------------------------ code tokens stream toward the lens
  const tokens: Sprite[] = []
  const tokenGroup = new Group()
  scene.add(tokenGroup)
  const palette = ['#4d8dff', '#93a7cc', '#f2b25c', '#eaf1ff']
  for (let i = 0; i < (isNarrow ? 0 : 22); i++) {
    const s = tokenSprite(TOKENS[i % TOKENS.length], palette[i % palette.length])
    track(s.material)
    track(s.material.map!)
    s.position.set((i % 2 ? 1 : -1) * (24 + Math.abs(Math.sin(i * 12.9898)) * 22), Math.cos(i * 78.233) * 0.5 * 30, -70 + ((i * 37) % 80))
    tokens.push(s)
    tokenGroup.add(s)
  }

  // ------------------------------------------------------------ loop
  let pointerX = 0, pointerY = 0, smoothX = 0, smoothY = 0
  let scrollY = window.scrollY, smoothScroll = scrollY, lastScroll = scrollY, boost = 0
  let width = 0, height = 0, last = performance.now()
  const onPointer = (e: PointerEvent) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1
    pointerY = (e.clientY / window.innerHeight) * 2 - 1
  }
  const onScroll = () => { scrollY = window.scrollY }
  window.addEventListener('pointermove', onPointer, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  const ro = new ResizeObserver(() => buildFleet(document.documentElement.scrollHeight / canvas.clientHeight)) // the canvas ignores a phone's address bar; the window does not

  const scroll = watchScroll()
  let isTurn = false
  modelsMade.then(() => { isTurn = true })
  // This dim, distant layer never needs more than about 72 pictures a second: on fast screens the rest of
  // the graphics card's time goes to the page. Slow devices draw it less often, and less finely.
  let minGap = 11
  const stopPace = onSlow((slowness) => {
    if (slowness === 1) renderer.setPixelRatio(1)
    if (slowness === 2) minGap = 30
  })

  function frame() {
    const now = performance.now()
    if (now - last < minGap) return
    if (isTurn && !scroll.isMoving()) orders.shift()?.()
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const t = now / 1000
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    smoothScroll += (scrollY - smoothScroll) * (1 - Math.exp(-dt * 9))
    boost += (Math.abs(scrollY - lastScroll) * 0.2 - boost) * 0.08
    lastScroll = scrollY
    smoothX += (pointerX - smoothX) * 0.05
    smoothY += (pointerY - smoothY) * 0.05

    const screens = smoothScroll / height
    const dive = Math.min(1, screens) // the first screen dives toward the globe
    const camY = -screens * STEP
    camera.position.set(smoothX * 2.2, camY - smoothY * 1.2, CAMERA_Z - dive * 8)
    camera.lookAt(smoothX * 0.6, camY - 1.5, 0)

    hub.group.rotation.y += dt * 0.03
    hub.group.rotation.x = 0.25 + dive * 0.9
    hub.update?.(dt, t, dive, 1)
    models.forEach((m, i) => { if (i > 0 && m.group.visible) m.update?.(dt, t, 0, 1) })
    for (const child of fleet.children) {
      child.visible = child.userData.isPrepared && Math.abs(child.position.y - camY) < 34 // skip whatever is off screen
      if (!child.visible) continue
      child.rotation.y = (child.userData.face as number) + Math.sin(t * 0.4 + child.id) * 0.35
      child.position.y += Math.sin(t * 0.6 + child.id) * dt * 0.15
    }

    for (let i = 0; i < RAIN; i++) {
      let y = rain[i * 3 + 1] - dt * rainSpeed[i] * (3 + boost * 0.3)
      if (y < camY - 26) y += 52
      if (y > camY + 26) y -= 52
      rain[i * 3 + 1] = y
    }
    rainGeo.attributes.position.needsUpdate = true

    tokenGroup.position.y = camY
    for (const s of tokens) {
      s.position.z += dt * (4 + boost)
      if (s.position.z > camera.position.z - 2) s.position.z -= 80
      // Faint, and kept to the margins, so they never compete with the text.
      s.material.opacity = Math.min(0.16, Math.max(0, (camera.position.z - s.position.z - 6) / 18))
    }
    renderer.render(scene, camera)
  }
  let isDisposed = false
  const ready = prepare(renderer, scene, camera, scene).catch(console.warn).then(() => {
    if (isDisposed) return
    ro.observe(document.body)
    frame()
    gsap.ticker.add(frame)
  })

  return {
    /** Settles once the first picture is drawn. */
    ready,
    dispose() {
      isDisposed = true
      gsap.ticker.remove(frame)
      stopPace()
      scroll.stop()
      ro.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', onScroll)
      models.forEach((m) => m.dispose())
      disposables.forEach((d) => d.dispose())
      studio.dispose()
      renderer.dispose()
    },
  }
}
