// Cyber security models: what protects systems, and what attacks them.
import { CylinderGeometry, ExtrudeGeometry, LatheGeometry, Shape, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clamp01, enamel, metal, MONO, print, seeded, workshop, type Model } from './kit'

const profile = (points: [number, number][]) => points.map(([x, y]) => new Vector2(x, y))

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
