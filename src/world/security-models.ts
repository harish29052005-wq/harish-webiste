// Cyber security models: what protects systems, and what attacks them.
import { CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clamp01, COLORS, enamel, glass, glow, matte, metal, MONO, print, seeded, sheet, slab, workshop, type Model } from './kit'

const profile = (points: [number, number][]) => points.map(([x, y]) => new Vector2(x, y))

// ------------------------------------------------------------------ fingerprint reader
/** Ridges of a whorl: distance from the core, bent by a slow swirl, cut into fine lines. */
function drawFingerprint(ctx: CanvasRenderingContext2D, size: number) {
  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size - 0.5) * 2, v = (y / size - 0.46) * 2
      const bend = Math.sin(u * 3.1 + 0.6) * 0.1 + Math.sin(v * 4.3) * 0.06 + Math.sin((u + v) * 7) * 0.025
      const r = Math.hypot(u * 1.25, v > 0 ? v * 0.72 : v * 0.98) + bend
      const pores = Math.sin(u * 61) * Math.sin(v * 57) * 0.35
      const line = clamp01((Math.sin(r * 74 + Math.atan2(v, u) * 2) + pores - 0.05) * 2.2)
      const edge = clamp01((1 - Math.hypot(u / 0.72, v / 0.94)) * 7)
      const i = (y * size + x) * 4
      image.data[i] = image.data[i + 1] = image.data[i + 2] = line * edge * 255
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}

export function fingerprint(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const body = sub()
  add(slab(1.3, 1.66, 0.24, 0.16, 0.035), metal(0x2b313d, 0.46), [0, 0, 0], body)
  add(slab(1.04, 1.3, 0.05, 0.12, 0.015), metal(0xaab2bf, 0.22), [0, 0.06, 0.115], body)
  add(sheet(0.97, 1.23, 0.1), matte(0x05070c, { roughness: 0.3 }), [0, 0.06, 0.142], body)
  const print512 = track(print(512, 512, (ctx) => drawFingerprint(ctx, 512)))
  const finger = new MeshStandardMaterial({ color: 0x000000, emissive: new Color(COLORS.signal), emissiveMap: print512, emissiveIntensity: 0.7, roughness: 0.25 })
  // The scanning light brightens the ridges it passes over.
  const beam = { value: 0 }
  finger.onBeforeCompile = (shader) => {
    shader.uniforms.beam = beam
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float beam;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float near = exp(-pow((vEmissiveMapUv.y - beam) * 13.0, 2.0));
        totalEmissiveRadiance = totalEmissiveRadiance * (1.0 + near * 3.0) + vec3(0.12, 0.9, 0.42) * near * (0.12 + totalEmissiveRadiance.b * 1.6);`)
  }
  add(sheet(0.94, 1.14, 0.09), finger, [0, 0.06, 0.145], body)
  add(sheet(1.0, 1.26, 0.11), glass(), [0, 0.06, 0.155], body)
  const led = glow(COLORS.green, 2)
  add(new CylinderGeometry(0.022, 0.022, 0.02, 24).rotateX(Math.PI / 2), led, [0, -0.7, 0.12], body)
  for (const [x, y] of [[-0.55, 0.73], [0.55, 0.73], [-0.55, -0.73], [0.55, -0.73]]) add(new CylinderGeometry(0.026, 0.026, 0.02, 6).rotateX(Math.PI / 2), metal(0x8d96a5), [x, y, 0.12], body)
  return {
    group,
    dispose,
    update(_, t) {
      beam.value = 0.5 + Math.cos(t * 1.1) * 0.5
      led.emissiveIntensity = t % 1.4 < 0.7 ? 2.4 : 0.3
    },
  }
}

// ------------------------------------------------------------------ cipher cube: engraved blocks that scramble themselves
export function cipher(seed = 1): Model {
  const { group, add, sub, track, dispose } = workshop()
  const rand = seeded(seed)
  const GLYPHS = '0123456789ABCDEF'
  const CELL = 128
  const engrave = (background: string, ink: (i: number) => string) => track(print(CELL * 4, CELL * 4, (ctx) => {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, CELL * 4, CELL * 4)
    ctx.font = `600 78px ${MONO}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ;[...GLYPHS].forEach((glyph, i) => {
      ctx.fillStyle = ink(i)
      ctx.fillText(glyph, (i % 4 + 0.5) * CELL, (Math.floor(i / 4) + 0.54) * CELL)
    })
  }))
  const lit = (i: number) => ['#4d8dff', '#000', '#f2b25c', '#000', '#7ee0a1'][(i * 3) % 5]
  const block = metal(0xffffff, 0.34, { map: engrave('#59647a', () => '#10141d'), emissive: 0xffffff, emissiveMap: engrave('#000', lit), emissiveIntensity: 1.5 })
  const frame = sub()
  frame.rotation.set(0.5, 0.6, 0)
  const layers = [-1, 0, 1].map((y) => {
    const cubes = []
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
      const cube = new RoundedBoxGeometry(0.352, 0.352, 0.352, 4, 0.035)
      // Each face shows one character of the engraving.
      const uv = cube.attributes.uv
      const perFace = uv.count / 6
      for (let face = 0; face < 6; face++) {
        const glyph = Math.floor(rand() * GLYPHS.length)
        for (let i = face * perFace; i < (face + 1) * perFace; i++) uv.setXY(i, (glyph % 4 + uv.getX(i)) / 4, (3 - Math.floor(glyph / 4) + uv.getY(i)) / 4)
      }
      cubes.push(cube.translate(x * 0.368, 0, z * 0.368))
    }
    const layer = sub([0, y * 0.368, 0], frame)
    add(mergeGeometries(cubes), block, [0, 0, 0], layer)
    cubes.forEach((cube) => cube.dispose())
    return layer
  })
  return {
    group,
    dispose,
    update(_, t) {
      // Layers take turns making a quarter turn.
      const beat = t * 0.7
      layers.forEach((layer, i) => {
        const turns = Math.floor((beat + 2 - i) / 3)
        const f = clamp01(((beat + 2 - i) % 3) * 1.4)
        layer.rotation.y = (turns + f * f * (3 - 2 * f)) * (Math.PI / 2) * (i % 2 ? -1 : 1)
      })
    },
  }
}

// ------------------------------------------------------------------ access key
export function key(): Model {
  const { group, add, sub, dispose } = workshop()
  const brass = metal(0xd8a04a, 0.26)
  const body = sub()
  body.rotation.z = -Math.PI / 4
  add(new TorusGeometry(0.27, 0.052, 24, 96), brass, [0, 0.55, 0], body).scale.z = 0.7
  for (const [x, y] of [[-0.12, 0.62], [0.12, 0.62], [0, 0.42]]) add(new TorusGeometry(0.095, 0.024, 16, 56), brass, [x, y, 0], body)
  // The shank is turned on a lathe, with collars under the bow and a tip.
  add(new LatheGeometry(profile([[0, -0.86], [0.035, -0.85], [0.05, -0.82], [0.05, 0.06], [0.085, 0.08], [0.085, 0.12], [0.058, 0.14], [0.058, 0.17], [0.095, 0.19], [0.095, 0.23], [0.05, 0.26], [0.05, 0.31]]), 48), brass, [0, 0, 0], body)
  const bit = new Shape(profile([[0, 0], [0.3, 0], [0.3, -0.09], [0.2, -0.09], [0.2, -0.14], [0.3, -0.14], [0.3, -0.27], [0.23, -0.27], [0.23, -0.21], [0.14, -0.21], [0.14, -0.36], [0, -0.36]]))
  add(new ExtrudeGeometry(bit, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 }), brass, [0.03, -0.42, -0.022], body)
  return { group, dispose, update: (_, t) => { body.rotation.y = Math.sin(t * 0.9) * 0.9 } }
}

// ------------------------------------------------------------------ phishing: a login card on a hook
export function hook(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const steel = metal(0xdde2ea, 0.14)
  const line = sub([0, 0.98, 0])
  // One bent wire: eye, shank, gape, then the point with its barb.
  const path = [[0, -0.24], [0, -0.7], [0, -1.05], [-0.05, -1.27], [-0.22, -1.38], [-0.4, -1.29], [-0.46, -1.1], [-0.46, -0.98]].map(([x, y]) => new Vector3(x, y, 0))
  add(new TubeGeometry(new CatmullRomCurve3(path), 120, 0.03, 20), steel, [0, 0, 0], line)
  add(new TorusGeometry(0.062, 0.022, 16, 48), steel, [0, -0.19, 0], line)
  add(new ConeGeometry(0.03, 0.2, 24), steel, [-0.46, -0.885, 0], line)
  add(new ConeGeometry(0.02, 0.15, 16), steel, [-0.425, -1.02, 0], line).rotation.z = -2.65
  add(new CylinderGeometry(0.0045, 0.0045, 0.5, 8), matte(0xe8edf7), [0, 0.1, 0], line)
  add(new TorusGeometry(0.03, 0.008, 8, 24).rotateX(1.2), matte(0xe8edf7), [0, -0.12, 0], line)
  const front = track(print(1024, 646, (ctx) => {
    ctx.fillStyle = '#f4f6fa'
    ctx.fillRect(0, 0, 1024, 646)
    ctx.fillStyle = '#1b3f8f'
    ctx.fillRect(0, 0, 1024, 128)
    ctx.fillStyle = '#fff'
    ctx.font = '600 52px "Geist Variable", system-ui, sans-serif'
    ctx.fillText('Verify your account', 56, 82)
    ctx.fillStyle = '#5b6475'
    ctx.font = '500 32px "Geist Variable", system-ui, sans-serif'
    ctx.fillText('Email', 56, 194)
    ctx.fillText('Password', 56, 356)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#a9b3c6'
    ctx.fillStyle = '#fff'
    for (const y of [212, 374]) { ctx.beginPath(); ctx.roundRect(56, y, 912, 88, 14); ctx.fill(); ctx.stroke() }
    ctx.fillStyle = '#1c2433'
    ctx.font = '500 36px "Geist Variable", system-ui, sans-serif'
    ctx.fillText('you@company.com', 84, 268)
    for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(98 + i * 36, 418, 10, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = '#c62f2f'
    ctx.beginPath()
    ctx.roundRect(56, 504, 340, 92, 14)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = '600 38px "Geist Variable", system-ui, sans-serif'
    ctx.fillText('Sign in', 164, 563)
  }))
  const card = sub([-0.22, -1.36, 0.02], line)
  card.rotation.z = 0.12
  add(slab(1.06, 0.67, 0.026, 0.05, 0.006), enamel(0xf0f2f6), [0, -0.2, 0], card)
  add(sheet(1.05, 0.66, 0.05), matte(0xe4e6ea, { map: front, roughness: 0.6, bumpMap: null }), [0, -0.2, 0.0145], card)
  return { group, dispose, update: (_, t) => { line.rotation.z = Math.sin(t * 1.2) * 0.1; card.rotation.y = Math.sin(t * 0.9) * 0.4 } }
}

// ------------------------------------------------------------------ shield: a steel guard with an enamelled field
export function shield(): Model {
  const { group, add, dispose } = workshop()
  const outline = (scale: number) => {
    const s = new Shape()
    s.moveTo(0, 0.86 * scale)
    s.bezierCurveTo(0.22 * scale, 0.74 * scale, 0.5 * scale, 0.68 * scale, 0.68 * scale, 0.68 * scale)
    s.bezierCurveTo(0.7 * scale, 0.05 * scale, 0.46 * scale, -0.55 * scale, 0, -0.88 * scale)
    s.bezierCurveTo(-0.46 * scale, -0.55 * scale, -0.7 * scale, 0.05 * scale, -0.68 * scale, 0.68 * scale)
    s.bezierCurveTo(-0.5 * scale, 0.68 * scale, -0.22 * scale, 0.74 * scale, 0, 0.86 * scale)
    return s
  }
  const plate = (scale: number, depth: number, bevel: number) =>
    new ExtrudeGeometry(outline(scale), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 32 })
  const steel = metal(0xc9d0dc, 0.24)
  add(plate(1, 0.08, 0.05), steel, [0, 0, -0.1])
  add(plate(0.84, 0.03, 0.03), enamel(0x0a2354), [0, 0, 0.03])
  // A keyhole, cut from bright steel.
  add(new CylinderGeometry(0.15, 0.15, 0.05, 48).rotateX(Math.PI / 2), steel, [0, 0.16, 0.1])
  const slot = new Shape(profile([[-0.06, 0.05], [0.06, 0.05], [0.11, -0.36], [-0.11, -0.36]]))
  add(new ExtrudeGeometry(slot, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 }), steel, [0, 0.1, 0.085])
  for (const [x, y] of [[-0.56, 0.6], [0.56, 0.6], [-0.53, 0], [0.53, 0], [-0.32, -0.46], [0.32, -0.46], [0, 0.74], [0, -0.74]]) add(new SphereGeometry(0.036, 20, 14), steel, [x, y, 0.03]).scale.z = 0.7
  return { group, dispose }
}
