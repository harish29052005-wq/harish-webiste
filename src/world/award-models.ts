// What the achievements look like in the hand: medals and diplomas.
import { CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { enamel, matte, metal, print, sheet, workshop, type Model } from './kit'

const DISPLAY = '"Unbounded Variable", system-ui, sans-serif'

/** Woven ribbon: coloured bands with a fine thread running across them. */
const weave = (bands: [string, number][]) => print(128, 512, (ctx) => {
  let x = 0
  for (const [color, share] of bands) {
    ctx.fillStyle = color
    ctx.fillRect(x, 0, share * 128 + 1, 512)
    x += share * 128
  }
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.07)'
    ctx.fillRect(0, y, 128, 2)
  }
})

// ------------------------------------------------------------------ medals: silver for second, bronze for third
const FINISH = { 1: [0xf0b24a, '#7a4d10'], 2: [0xd9dfe8, '#4d5563'], 3: [0xc27a45, '#4f2811'] } as const

export function medal(rank: 1 | 2 | 3): Model {
  const { group, add, sub, track, dispose } = workshop()
  const [color, recess] = FINISH[rank]
  const bare = metal(color, 0.24)
  const swing = sub([0, 1, 0])
  const cloth = matte(0xffffff, { map: track(weave([['#12326e', 0.3], ['#f2f4f8', 0.1], ['#f2b25c', 0.2], ['#f2f4f8', 0.1], ['#12326e', 0.3]])) })
  for (const side of [-1, 1]) {
    const strap = add(sheet(0.27, 1.02, 0.01), cloth, [side * 0.135, -0.4, side * 0.012], swing)
    strap.rotation.z = side * -0.27
    const back = add(sheet(0.27, 1.02, 0.01), cloth, [side * 0.135, -0.4, side * 0.012 - 0.002], swing)
    back.rotation.set(0, Math.PI, side * 0.27)
  }
  add(new TorusGeometry(0.075, 0.018, 16, 48), bare, [0, -0.93, 0.01], swing)
  add(new TorusGeometry(0.04, 0.016, 16, 32).rotateY(Math.PI / 2), bare, [0, -1.02, 0.01], swing)

  const disc = sub([0, -1.45, 0.01], swing)
  add(new CylinderGeometry(0.42, 0.42, 0.045, 128).rotateX(Math.PI / 2), bare, [0, 0, 0], disc)
  add(new TorusGeometry(0.415, 0.03, 20, 128), bare, [0, 0, 0], disc)
  add(new TorusGeometry(0.352, 0.008, 12, 128), bare, [0, 0, 0.024], disc)
  // The numeral is struck into the metal, darker where polish never reaches.
  const struck = (isHeight: boolean) => track(print(512, 512, (ctx) => {
    ctx.fillStyle = isHeight ? '#fff' : `#${color.toString(16)}`
    ctx.fillRect(0, 0, 512, 512)
    ctx.fillStyle = ctx.strokeStyle = isHeight ? '#000' : recess
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 260px ${DISPLAY}`
    ctx.fillText(String(rank), 256, 268)
  }))
  const height = struck(true)
  height.colorSpace = ''
  add(sheet(0.7, 0.7, 0.3499), metal(0xffffff, 0.3, { map: struck(false), bumpMap: height, bumpScale: 5 }), [0, 0, 0.0232], disc)
  // Laurel, open at the top.
  const leaves = []
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) for (const lane of [0, 1]) {
    const a = -Math.PI / 2 + side * (0.2 + i * 0.27)
    const leaf = new SphereGeometry(0.04, 12, 8).scale(1, 0.36, 0.34)
    leaf.rotateZ(a + side * (Math.PI / 2) + side * (lane ? -0.55 : 0.55))
    leaves.push(leaf.translate(Math.cos(a) * (0.272 + lane * 0.044), Math.sin(a) * (0.272 + lane * 0.044), 0.026))
  }
  add(mergeGeometries(leaves), bare, [0, 0, 0], disc)
  leaves.forEach((g) => g.dispose())
  return {
    group,
    dispose,
    update(_, t) {
      swing.rotation.z = Math.sin(t * 1.3 + rank) * 0.07
      disc.rotation.y = Math.sin(t * 0.9 + rank) * 0.38
    },
  }
}

// ------------------------------------------------------------------ diplomas, rolled and tied with ribbon
export function diploma(): Model {
  const { group, add, sub, dispose } = workshop()
  const paper = matte(0xf1e8d3, { roughness: 0.9 })
  const satin = enamel(0xa81f2d, { roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 })
  const seal = enamel(0xe2a234, { metalness: 0.55, roughness: 0.4 })

  /** The edge of a sheet rolled up on itself, as an outline to extrude. */
  const spiral = () => {
    const outer: Vector2[] = [], inner: Vector2[] = []
    for (let i = 0; i <= 260; i++) {
      const a = (i / 260) * Math.PI * 2 * 4.2
      const r = 0.2 - (i / 260) * 0.12
      outer.push(new Vector2(Math.cos(a) * r, Math.sin(a) * r))
      inner.push(new Vector2(Math.cos(a) * (r - 0.011), Math.sin(a) * (r - 0.011)))
    }
    return new Shape([...outer, ...inner.reverse()])
  }
  const roll = (parent: Group, length: number) => {
    const scroll = add(new ExtrudeGeometry(spiral(), { depth: length, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -length / 2).rotateY(Math.PI / 2), paper, [0, 0, 0], parent)
    scroll.rotation.x = 0.7
    add(new CylinderGeometry(0.206, 0.206, 0.15, 64, 1, true).rotateZ(Math.PI / 2), satin, [0, 0, 0], parent)
    // The bow: two loops and two loose ends, tied in front.
    const bow = sub([0, 0.03, 0.215], parent)
    for (const side of [-1, 1]) {
      const loop = new CatmullRomCurve3([[0, 0, 0], [0.12, 0.1, 0.05], [0.27, 0.12, 0.05], [0.29, 0, 0.03], [0.16, -0.03, 0.02]].map(([x, y, z]) => new Vector3(x * side, y, z)), true)
      add(new TubeGeometry(loop, 64, 0.03, 12, true), satin, [0, 0, 0], bow).scale.z = 0.7
      const tail = new CatmullRomCurve3([[0, 0, 0], [0.07, -0.12, 0.04], [0.15, -0.24, 0.01], [0.17, -0.36, 0.03]].map(([x, y, z]) => new Vector3(x * side, y, z)))
      add(new TubeGeometry(tail, 40, 0.032, 10), satin, [0, 0, 0], bow).scale.z = 0.4
    }
    add(new SphereGeometry(0.055, 24, 16), satin, [0, 0, 0.02], bow).scale.z = 0.7
    return bow
  }
  const back = sub([0.04, 0.24, -0.22])
  back.rotation.set(0.1, 0.25, 0.52)
  roll(back, 1.5)
  const front = sub([0, -0.16, 0.16])
  front.rotation.set(0.1, -0.2, -0.24)
  roll(front, 1.62)
  // A gold seal on the front one.
  const rosette = sub([0.5, 0.02, 0.2], front)
  add(new CylinderGeometry(0.1, 0.1, 0.02, 64).rotateX(Math.PI / 2), seal, [0, 0, 0], rosette)
  const teeth = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    return new CylinderGeometry(0.014, 0.014, 0.018, 12).rotateX(Math.PI / 2).translate(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0)
  })
  add(mergeGeometries(teeth), seal, [0, 0, 0], rosette)
  teeth.forEach((g) => g.dispose())
  add(new TorusGeometry(0.068, 0.007, 10, 48), seal, [0, 0, 0.012], rosette)
  return { group, dispose, update: (_, t) => { group.position.y = Math.sin(t * 0.9) * 0.02 } }
}
