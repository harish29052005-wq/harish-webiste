// A kraft envelope, folded from four flaps and closed with wax: it opens as it reaches the reader, and the letter slides out.
import {
  DoubleSide, ExtrudeGeometry, PlaneGeometry, RepeatWrapping, Shape, Vector2, type MeshStandardMaterialParameters,
} from 'three'
import { clamp01, enamel, matte, print, seeded, sheet, slab, workshop, type Model } from './kit'
import { sideOn, strip } from './work-bag'

const W = 1.62, H = 1.06
const LETTER_WIDTH = W - 0.14, LETTER_HEIGHT = H - 0.06
const SEAL = 0.112

/** Pressed paper: pulp, stray fibres and specks. */
const pulp = () => {
  const rand = seeded(7)
  const texture = print(1024, 1024, (ctx) => {
    ctx.fillStyle = '#c79a66'
    ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 26000; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,226,180,0.1)' : 'rgba(84,50,18,0.09)'
      ctx.fillRect(rand() * 1024, rand() * 1024, 2 + rand() * 16, 1 + rand() * 1.5)
    }
    for (let i = 0; i < 1500; i++) {
      const x = rand() * 1024, y = rand() * 1024, a = rand() * Math.PI
      ctx.strokeStyle = rand() > 0.45 ? 'rgba(255,236,200,0.28)' : 'rgba(70,40,14,0.26)'
      ctx.lineWidth = 0.6 + rand() * 0.9
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + 0.7) * 20, y + Math.sin(a + 0.7) * 20)
      ctx.stroke()
    }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

const LINES = ['Have an idea, a role or', 'a project in mind?', "Let's build it together."]

const writing = () => print(1400, 946, (ctx) => {
  ctx.fillStyle = '#fbf8f1'
  ctx.fillRect(0, 0, 1400, 946)
  const rand = seeded(3)
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(150,130,95,0.07)'
    ctx.fillRect(rand() * 1400, rand() * 946, 1 + rand() * 7, 1)
  }
  // Folded in three to fit: each crease catches light on one side and shade on the other.
  for (const y of [315, 631]) {
    const crease = ctx.createLinearGradient(0, y - 26, 0, y + 26)
    crease.addColorStop(0, 'rgba(90,75,50,0)')
    crease.addColorStop(0.48, 'rgba(90,75,50,0.12)')
    crease.addColorStop(0.52, 'rgba(255,255,255,0.9)')
    crease.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = crease
    ctx.fillRect(0, y - 26, 1400, 52)
  }
  // Large and dark enough to read on a phone; the lines keep clear of the creases.
  ctx.fillStyle = '#0c1838'
  ctx.font = '700 132px "Geist Variable", system-ui, sans-serif'
  ctx.fillText("Hello! I'm Harish.", 90, 158)
  ctx.font = '600 86px "Geist Variable", system-ui, sans-serif'
  LINES.forEach((line, i) => ctx.fillText(line, 90, [274, 412, 520][i]))
})

/** The stamp's mark, pressed into the wax. */
const mark = () => {
  const texture = print(256, 256, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 256, 256)
    ctx.filter = 'blur(2px)'
    ctx.strokeStyle = ctx.fillStyle = '#000'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.arc(128, 128, 110, 0, Math.PI * 2)
    ctx.stroke()
    ctx.font = '700 118px "Geist Variable", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('H', 128, 136)
  })
  texture.colorSpace = ''
  return texture
}

export function envelope(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const fibres = track(pulp())
  const kraft = (extra: MeshStandardMaterialParameters = {}) => matte(0xffffff, { map: fibres, bumpMap: fibres, bumpScale: 1.1, roughness: 0.94, side: DoubleSide, ...extra })
  const paper = kraft(), inside = kraft({ color: 0x8d8378 })
  const body = sub([0, -0.22, 0])

  add(slab(W, H, 0.012, 0.014, 0.004), paper, [0, 0, -0.045], body)
  add(sheet(W - 0.03, H - 0.03, 0.01), inside, [0, 0, -0.036], body)

  /** One flap, from its fold to a rounded tip, swelling a little over what is inside. */
  const leaf = (fold: number, depth: number, swell: number, tip = 0.07) => {
    const path = sideOn([[0, 0], [-depth * 0.12, swell * 0.7], [-depth * 0.45, swell], [-depth * 0.8, swell * 0.75], [-depth, swell * 0.5]])
    // Straight edges from the fold that meet the round tip without a corner.
    const reach = Math.hypot(depth - tip, fold / 2)
    const angle = Math.atan2(fold / 2, depth - tip) + Math.acos(tip / reach)
    const meet = tip + Math.cos(angle) * tip, width = Math.sin(angle) * tip
    return strip(path, 0.007, (left) => Math.max(0.001, left < meet
      ? Math.sqrt(Math.max(0, tip * tip - (tip - left) ** 2))
      : width + ((fold / 2 - width) * (left - meet)) / (depth - meet)), 0, 72, 16)
  }
  for (const side of [-1, 1]) {
    const flap = add(leaf(H, W / 2 + 0.03, 0.022), paper, [(side * W) / 2, 0, 0.004], body)
    flap.rotation.z = (-side * Math.PI) / 2
  }
  const bottom = add(leaf(W, H * 0.6, 0.034), paper, [0, -H / 2, 0.01], body)
  bottom.rotation.set(0, 0, Math.PI)

  // ---- the top flap, lined, with its seal
  const flap = sub([0, H / 2, 0], body)
  add(leaf(W, 0.68, 0.03), paper, [0, 0, 0], flap)
  const lining = add(leaf(W - 0.1, 0.645, 0.03), matte(0x1b3f86, { side: DoubleSide, roughness: 0.8 }), [0, -0.012, -0.008], flap)
  lining.castShadow = false
  const rand = seeded(5)
  const bumps = Array.from({ length: 5 }, () => rand() * Math.PI * 2)
  const puddle = new Shape(Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * Math.PI * 2
    const r = SEAL + bumps.reduce((sum, phase, k) => sum + Math.sin(a * (k + 2) + phase) * 0.0035, 0)
    return new Vector2(Math.cos(a) * r, Math.sin(a) * r)
  }))
  const gloss = { roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18 }
  const wax = enamel(0x9c1616, gloss)
  add(new ExtrudeGeometry(puddle, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 8 }), wax, [0, -0.5, 0.052], flap)
  const rim = 0.086
  add(new ExtrudeGeometry(new Shape().absarc(0, 0, rim + 0.012, 0, Math.PI * 2), { depth: 0.002, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 4, curveSegments: 40 }), wax, [0, -0.5, 0.076], flap)
  add(sheet(rim * 2, rim * 2, rim - 0.001), enamel(0x8c1212, { ...gloss, bumpMap: track(mark()), bumpScale: 7 }), [0, -0.5, 0.0855], flap)

  // ---- the letter
  const page = new PlaneGeometry(LETTER_WIDTH, LETTER_HEIGHT, 24, 72)
  const at = page.attributes.position
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i) / LETTER_HEIGHT + 0.5, x = at.getX(i) / LETTER_WIDTH
    const third = (y * 3) % 1
    // Never quite flat again: each third bows out between its creases, and the top edge curls.
    at.setZ(i, Math.sin(third * Math.PI) * 0.012 + Math.max(0, y - 0.72) ** 2 * 0.55 * (1 + x * 0.6))
  }
  page.computeVertexNormals()
  const letter = add(page, matte(0xf2efe8, { map: track(writing()), side: DoubleSide, roughness: 0.92, bumpScale: 0.25 }), [0, 0, -0.022], body)

  let open = 0
  return {
    group,
    dispose,
    update(dt, t, p) {
      open += (clamp01((p - 0.12) / 0.2) - open) * Math.min(1, dt * 3)
      const lift = clamp01(open * 2)
      flap.rotation.x = -lift * 3.32 // over the top, to rest behind the letter
      flap.position.z = 0.04 - lift * 0.09
      const rise = Math.max(0, open * 2 - 1)
      letter.position.y = rise * 0.54 + Math.sin(t * 1.4) * 0.008 * rise
      group.rotation.set(-0.1 + Math.sin(t * 0.7) * 0.015, -0.14 + Math.sin(t * 0.5) * 0.04, 0.02)
    },
  }
}
