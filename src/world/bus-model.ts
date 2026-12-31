// A city bus built in metres (x forward, y up, z to its right), then scaled down: painted panels, tinted glass, seats, lamps and turning wheels.
import {
  BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, MathUtils,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
  type Object3D,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { enamel, fuse, glow, matte, metal, print, sheet, slab, workshop, type Model, SANS } from './kit'

const SCALE = 0.2
const HALF_LENGTH = 5, HALF_WIDTH = 1.25, FRONT_RADIUS = 0.5, REAR_RADIUS = 0.42
const AXLES = [2.35, -2.9], AXLE_HEIGHT = 0.5, TYRE = 0.5, ARCH = 0.62
const SILL = 0.32, EAVES = 2.72
const YELLOW = '#f5ad0c'

interface Column { x: number; z: number; nx: number; nz: number; s: number }

/** The outline seen from above, starting behind the front left corner: left side, rear, right side, nose. */
function outline() {
  const columns: Column[] = []
  let s = 0
  const push = (x: number, z: number, nx: number, nz: number) => {
    const last = columns.at(-1)
    if (last) s += Math.hypot(x - last.x, z - last.z)
    columns.push({ x, z, nx, nz, s })
  }
  const line = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, steps: number) => {
    for (let i = columns.length ? 1 : 0; i <= steps; i++) push(MathUtils.lerp(x0, x1, i / steps), MathUtils.lerp(z0, z1, i / steps), nx, nz)
  }
  const corner = (x: number, z: number, r: number, from: number) => {
    for (let i = 1; i <= 10; i++) {
      const a = from - (i / 10) * (Math.PI / 2)
      push(x + Math.cos(a) * r, z + Math.sin(a) * r, Math.cos(a), Math.sin(a))
    }
  }
  const front = HALF_LENGTH - FRONT_RADIUS, rear = REAR_RADIUS - HALF_LENGTH
  line(front, -HALF_WIDTH, rear, -HALF_WIDTH, 0, -1, 40)
  corner(rear, REAR_RADIUS - HALF_WIDTH, REAR_RADIUS, -Math.PI / 2)
  line(-HALF_LENGTH, REAR_RADIUS - HALF_WIDTH, -HALF_LENGTH, HALF_WIDTH - REAR_RADIUS, -1, 0, 8)
  corner(rear, HALF_WIDTH - REAR_RADIUS, REAR_RADIUS, Math.PI)
  line(rear, HALF_WIDTH, front, HALF_WIDTH, 0, 1, 40)
  corner(front, HALF_WIDTH - FRONT_RADIUS, FRONT_RADIUS, Math.PI / 2)
  line(HALF_LENGTH, HALF_WIDTH - FRONT_RADIUS, HALF_LENGTH, FRONT_RADIUS - HALF_WIDTH, 1, 0, 12)
  corner(front, FRONT_RADIUS - HALF_WIDTH, FRONT_RADIUS, 0)
  return columns
}
const COLUMNS = outline()
const AROUND = COLUMNS.at(-1)!.s
const LEFT = 0 // where along the outline each face begins
const FRONT_MIDDLE = AROUND - (Math.PI / 2) * FRONT_RADIUS - (HALF_WIDTH - FRONT_RADIUS)
const REAR_MIDDLE = COLUMNS[40].s + (Math.PI / 2) * REAR_RADIUS + HALF_WIDTH - REAR_RADIUS
const RIGHT = COLUMNS[68].s
const onLeft = (x: number) => LEFT + HALF_LENGTH - FRONT_RADIUS - x
const onRight = (x: number) => RIGHT + x + HALF_LENGTH - REAR_RADIUS

/** The nose is bowed, and leans back from the foot of the windscreen. */
function lean(x: number, y: number, z: number) {
  const nose = MathUtils.smoothstep(x, 3.8, HALF_LENGTH)
  return x - nose * (0.13 * (z / HALF_WIDTH) ** 2 + Math.max(0, y - 1.25) * 0.15)
}

/** Skins the outline between rows of [height, inset]; `keep` picks part of the way round. */
function shell(rows: [number, number][], keep: (c: Column) => boolean = () => true, crown = false) {
  const points: number[] = [], uvs: number[] = [], index: number[] = []
  const place = (c: Column, y: number, inset: number, narrow = 1) => {
    const x = c.x - c.nx * inset, z = (c.z - c.nz * inset) * narrow
    points.push(lean(x, y, z), y, z)
    uvs.push(c.s / AROUND, (y - SILL) / (EAVES - SILL))
  }
  for (const [y, inset] of rows) for (const c of COLUMNS) place(c, y, inset)
  const levels = rows.length + (crown ? 4 : 0)
  if (crown) for (let k = 1; k <= 4; k++) for (const c of COLUMNS) place(c, rows.at(-1)![0] + 0.045 * (1 - (1 - k / 4) ** 2), rows.at(-1)![1], 1 - k / 4)
  const n = COLUMNS.length
  for (let j = 0; j < levels - 1; j++) for (let i = 0; i < n - 1; i++) {
    if (!keep(COLUMNS[i]) || !keep(COLUMNS[i + 1])) continue
    const a = j * n + i, b = a + n
    index.push(a, a + 1, b + 1, a, b + 1, b)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Where the outline meets itself, both edges share one direction, so the join cannot be seen.
  const normal = geometry.attributes.normal
  const first = new Vector3(), last = new Vector3()
  for (let j = 0; j < levels; j++) {
    first.fromBufferAttribute(normal, j * n).add(last.fromBufferAttribute(normal, j * n + n - 1)).normalize()
    normal.setXYZ(j * n, first.x, first.y, first.z)
    normal.setXYZ(j * n + n - 1, first.x, first.y, first.z)
  }
  return geometry
}

const TALL = 512
const WIDE = 4096
/** Everything on the flat of the bodywork, with the windows and wheel arches cut out. */
function bodywork() {
  return print(WIDE, TALL, (ctx) => {
    const px = WIDE / AROUND, py = TALL / (EAVES - SILL)
    const box = (s: number, y: number, width: number, height: number) => [s * px, (EAVES - y - height) * py, width * px, height * py] as const
    const fill = (color: string, s: number, y: number, width: number, height: number, radius = 0) => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(...box(s, y, width, height), radius * px)
      ctx.fill()
    }
    const cut = (s: number, y: number, width: number, height: number, radius = 0.07) => {
      fill('#07090c', s - 0.045, y - 0.045, width + 0.09, height + 0.09, radius + 0.04) // rubber seal
      ctx.globalCompositeOperation = 'destination-out'
      fill('#000', s, y, width, height, radius)
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = '#1d2229'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    const seam = (s: number, y: number, width: number, height: number) => {
      fill('rgba(70,40,0,0.65)', s, y, width, height)
      fill('rgba(255,240,190,0.5)', s + (width < height ? 0.014 : 0), y - (width < height ? 0 : 0.014), width, height)
    }

    fill(YELLOW, 0, SILL, AROUND, EAVES - SILL)
    fill('#f3f1ea', 0, 0.98, AROUND, 0.2)
    fill('#12305f', 0, 0.92, AROUND, 0.05)
    // Road dust, thickest at the skirt.
    const dust = ctx.createLinearGradient(0, TALL, 0, TALL * 0.7)
    dust.addColorStop(0, 'rgba(60,44,24,0.5)')
    dust.addColorStop(1, 'rgba(60,44,24,0)')
    ctx.fillStyle = dust
    ctx.fillRect(0, 0, WIDE, TALL)

    for (const at of [onLeft, onRight]) {
      const left = at === onLeft
      const span = (x0: number, x1: number) => Math.min(at(x0), at(x1))
      fill('#0b0e13', span(-4.45, left ? 3.3 : 4.35), 1.36, left ? 7.75 : 8.8, 1.14, 0.1)
      for (let i = 0; i < 6; i++) {
        const x = -4.37 + i * 1.28
        cut(span(x, x + 1.19), 1.44, 1.19, 0.98)
        fill('#1d2229', span(x, x + 1.19) + 0.56, 1.44, 0.07, 0.98) // sliding pane
      }
      for (const x of [-4.4, -3.75, -1.95, -0.7, 0.55, 1.5, 3.2]) seam(at(x), SILL, 0.012, 0.6)
      for (let x = -4.4; x < 3.2; x += 0.16) fill('rgba(90,55,0,0.45)', at(x), 1.24, 0.022, 0.022, 0.011)
      seam(span(-4.5, 3.3), 0.9, 7.8, 0.012)
      for (const x of [-4.1, -0.1, 1.1]) fill('#ff7a18', at(x) - 0.06, 0.66, 0.12, 0.05, 0.01)
      for (const x of AXLES) {
        for (const [radius, erase] of [[ARCH + 0.07, false], [ARCH, true]] as const) {
          ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over'
          ctx.fillStyle = '#101317'
          ctx.beginPath()
          ctx.ellipse(at(x) * px, (EAVES - AXLE_HEIGHT) * py, radius * px, radius * py, 0, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalCompositeOperation = 'source-over'
      }
    }
    // The door, in two folding leaves, and the driver's own window opposite.
    fill('#0b0e13', onLeft(4.42), 0.42, 0.98, 2.1, 0.06)
    for (const x of [4.36, 3.89]) {
      cut(onLeft(x), 0.62, 0.39, 1.78, 0.05)
      fill('#c9ced6', onLeft(x) + (x > 4 ? 0.33 : 0.03), 1.05, 0.03, 0.7, 0.015)
    }
    cut(onRight(3.42), 1.3, 0.86, 1.12)
    // Windscreen and rear window.
    fill('#0b0e13', FRONT_MIDDLE - 1.22, 1.2, 2.44, 1.52, 0.12)
    cut(FRONT_MIDDLE - 1.13, 1.28, 2.26, 1.38, 0.12)
    cut(REAR_MIDDLE - 0.85, 1.5, 1.7, 0.85, 0.12)
    for (const side of [-1, 1]) {
      fill('#b01218', REAR_MIDDLE + side * 0.95 - 0.09, 0.75, 0.18, 0.3, 0.03)
      fill('#ff8a1c', REAR_MIDDLE + side * 0.95 - 0.09, 1.07, 0.18, 0.14, 0.03)
    }
    seam(FRONT_MIDDLE - 0.95, 1.1, 1.9, 0.012)

    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    const word = (text: string, s: number, y: number, size: number, color: string) => {
      ctx.save()
      ctx.translate(s * px, (EAVES - y) * py)
      ctx.scale(px / py, 1)
      ctx.font = `700 ${size * py}px ${SANS}`
      ctx.fillStyle = color
      ctx.fillText(text, 0, 0)
      ctx.restore()
    }
    word('CITY BUS', onLeft(-0.3), 1.085, 0.17, '#12305f')
    word('CITY BUS', onRight(-0.3), 1.085, 0.17, '#12305f')
  })
}

/** The route in amber LEDs. */
const routeBoard = () => print(768, 128, (ctx) => {
  ctx.fillStyle = '#ffb02e'
  ctx.font = `700 92px ${SANS}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('104  BELAGAVI', 384, 70)
  ctx.fillStyle = '#050505'
  for (let x = 0; x < 768; x += 7) ctx.fillRect(x, 0, 2, 128)
  for (let y = 0; y < 128; y += 7) ctx.fillRect(0, y, 768, 2)
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillRect(0, 0, 768, 128)
})

export function bus(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const body = sub()
  body.scale.setScalar(SCALE)
  body.rotation.set(0.1, Math.PI + 1.02, 0)
  const chassis = sub([0, -1.55, 0], body)
  const part = (geometry: BufferGeometry, material: Parameters<typeof add>[1], at?: [number, number, number], parent: Object3D = chassis) => add(geometry, material, at, parent)

  const rubber = matte(0x0c0d0f, { roughness: 0.9 })
  const trim = matte(0x15181d, { roughness: 0.55 })
  const chrome = metal(0xe6eaf0, 0.12)
  const steel = metal(0xb9c0ca, 0.38)
  const yellow = enamel(YELLOW, { roughness: 0.45, clearcoatRoughness: 0.1 })
  const liner = new MeshBasicMaterial({ color: 0x040506, side: DoubleSide })

  // ---- bodywork: outside, inside, and the glass between
  const art = track(bodywork())
  const walls: [number, number][] = [[SILL, 0.04], [0.38, 0], [0.9, 0], [1.3, 0], [1.9, 0.02], [2.4, 0.045], [EAVES, 0.07]]
  const roof: [number, number][] = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * (Math.PI / 2)
    return [EAVES + Math.sin(a) * 0.3, 0.07 + (1 - Math.cos(a)) * 0.34]
  })
  const skin = shell(walls)
  part(skin, new MeshPhysicalMaterial({ map: art, alphaTest: 0.5, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08 }))
  part(shell(walls.map(([y, inset]) => [y, inset + 0.06])), new MeshStandardMaterial({ map: art, alphaTest: 0.5, color: 0x3a3f47, roughness: 0.9, side: DoubleSide }))
  part(shell(roof, undefined, true), yellow)
  part(shell(roof.map(([y, inset]) => [y - 0.05, inset + 0.03]), undefined, true), matte(0x8d929a, { side: DoubleSide }))
  const tint = new MeshPhysicalMaterial({ color: 0x0a1016, roughness: 0.03, transparent: true, opacity: 0.5, envMapIntensity: 3.4, depthWrite: false })
  part(shell(walls.slice(3).map(([y, inset]) => [y === 1.3 ? 1.2 : y, inset + 0.025])), tint)
  part(shell([[0.5, 0.025], [1.2, 0.025]], (c) => c.nz === -1 && c.x > 3.2), tint)

  // ---- raised trim: bumpers, a rub rail and the gutter above the windows
  const ridge = (y: number, height: number, out: number): [number, number][] => [[y, 0.02], [y + 0.02, -out], [y + height - 0.02, -out], [y + height, 0.02]]
  part(shell(ridge(0.3, 0.36, 0.07), (c) => c.nx > 0.05), trim)
  part(shell(ridge(0.3, 0.36, 0.07), (c) => c.nx < -0.05), trim)
  part(shell([[2.5, 0.045], [2.51, 0.0], [2.54, 0.0], [2.56, 0.06]], (c) => Math.abs(c.nz) === 1 && c.x < 4.3), yellow)

  // ---- nose
  const onNose = (y: number, z: number, out = 0) => {
    const mount = sub([lean(HALF_LENGTH, y, z) + out, y, z], chassis)
    mount.rotation.y = Math.PI / 2 - z * 0.166
    return mount
  }
  const lamp = glow(0xfff3d8, 1.5)
  const amber = glow(0xff8a1c, 0.7)
  const lens = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.16, envMapIntensity: 2.5, depthWrite: false })
  for (const side of [-1, 1]) {
    const light = onNose(0.86, side * 0.7, -0.01)
    part(slab(0.56, 0.26, 0.1, 0.09, 0.015), trim, [0, 0, 0], light)
    for (const x of [-0.13, 0.08]) {
      part(new LatheGeometry([[0.03, 0], [0.06, 0.012], [0.085, 0.035], [0.095, 0.06], [0.1, 0.06]].map(([r, y]) => new Vector2(r, y)), 32).rotateX(Math.PI / 2), chrome, [x * side * -1, 0, 0.035], light)
      part(new SphereGeometry(0.042, 20, 12), lamp, [x * side * -1, 0, 0.05], light)
    }
    part(slab(0.07, 0.18, 0.03, 0.02, 0.006), amber, [side * -0.225, 0, 0.055], light)
    part(slab(0.55, 0.25, 0.012, 0.085, 0.004), lens, [0, 0, 0.105], light)
    const fog = onNose(0.48, side * 0.72, 0.07)
    part(new CylinderGeometry(0.075, 0.075, 0.03, 28).rotateX(Math.PI / 2), chrome, [0, 0, 0], fog)
    part(new SphereGeometry(0.06, 20, 10).scale(1, 1, 0.35), lens, [0, 0, 0.015], fog)
  }
  const grille = onNose(0.86, 0)
  part(slab(0.72, 0.24, 0.05, 0.05, 0.012), trim, [0, 0, 0], grille)
  for (let i = 0; i < 4; i++) part(slab(0.64, 0.018, 0.02, 0.006, 0.005), steel, [0, -0.075 + i * 0.05, 0.03], grille)
  part(new TorusGeometry(0.065, 0.012, 10, 36), chrome, [0, 0, 0.05], grille)
  part(new CylinderGeometry(0.06, 0.06, 0.02, 32).rotateX(Math.PI / 2), enamel(0x12305f), [0, 0, 0.045], grille)
  const plate = track(print(512, 112, (ctx) => {
    ctx.fillStyle = '#f4c21a'
    ctx.fillRect(0, 0, 512, 112)
    ctx.fillStyle = '#111'
    ctx.font = `700 78px ${SANS}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('KA 22 F 4012', 256, 60)
  }))
  part(sheet(0.56, 0.125, 0.015), matte(0xffffff, { map: plate }), [0, 0, 0], onNose(0.48, 0, 0.078))
  for (const [z, turn] of [[0.55, 1.16], [-0.35, 1.16]] as const) {
    const wiper = onNose(1.27, z, 0.03)
    wiper.rotation.x = -0.15
    part(new CylinderGeometry(0.011, 0.016, 0.8, 8).translate(0, 0.4, 0).rotateZ(turn), rubber, [0, 0, 0], wiper)
  }
  const board = part(sheet(1.5, 0.24, 0.02), new MeshBasicMaterial({ map: track(routeBoard()), color: 0xffffff }), [lean(HALF_LENGTH, 2.5, 0.6) - 0.09, 2.49, 0])
  board.rotation.set(0, Math.PI / 2, 0)

  // ---- mirrors on their arms
  for (const side of [-1, 1]) {
    const arm = new CatmullRomCurve3([[4.62, 2.62, 1.12], [4.95, 2.66, 1.3], [5.12, 2.5, 1.46], [5.12, 2.3, 1.48]].map(([x, y, z]) => new Vector3(x, y, z * side)))
    part(new TubeGeometry(arm, 24, 0.022, 10), trim)
    part(new RoundedBoxGeometry(0.12, 0.46, 0.25, 5, 0.05), trim, [5.12, 2.08, side * 1.48])
    const face = part(sheet(0.2, 0.4, 0.03), metal(0xffffff, 0.03), [5.055, 2.08, side * 1.48])
    face.rotation.y = -Math.PI / 2
  }

  // ---- roof: vents and the air conditioner
  part(new RoundedBoxGeometry(2.3, 0.26, 1.5, 5, 0.1), enamel(0xe9e7df, { roughness: 0.5 }), [-1.4, 3.13, 0])
  for (const x of [-2.1, -1.4, -0.7]) part(new CylinderGeometry(0.24, 0.24, 0.02, 32), trim, [x, 3.265, 0])
  part(new RoundedBoxGeometry(0.75, 0.08, 0.75, 4, 0.03), enamel(0xe9e7df, { roughness: 0.5 }), [2, 3.08, 0])
  for (const side of [-1, 0, 1]) part(new SphereGeometry(0.05, 16, 8), amber, [lean(4.6, 3, side), 2.98, side * 0.7])

  // ---- inside: floor, seats, rails and the driver's place
  part(new RoundedBoxGeometry(9.3, 0.14, 2.2, 2, 0.05), rubber, [-0.1, 0.42, 0])
  const fabric = matte(0x24539c), shellGrey = matte(0x59616d)
  // One set of shapes for every seat and rail.
  const cushion = new RoundedBoxGeometry(0.46, 0.12, 0.44, 2, 0.05)
  const back = new RoundedBoxGeometry(0.11, 0.78, 0.44, 2, 0.05).rotateZ(0.14)
  const panel = new RoundedBoxGeometry(0.03, 0.7, 0.4, 1, 0.015).rotateZ(0.14)
  const foot = new RoundedBoxGeometry(0.3, 0.5, 0.3, 1, 0.03)
  const seat = (x: number, z: number) => {
    part(cushion, fabric, [x, 1.0, z])
    part(back, fabric, [x - 0.27, 1.4, z])
    part(panel, shellGrey, [x - 0.34, 1.38, z])
    part(foot, shellGrey, [x, 0.72, z])
  }
  for (let i = 0; i < 9; i++) for (const z of [-0.95, -0.48, 0.48, 0.95]) seat(-4.1 + i * 0.8, z)
  seat(3.55, 0.62)
  const pole = metal(0xf2b233, 0.3)
  for (const x of [-3.6, -2, -0.4, 1.2, 2.8]) for (const z of [-0.24, 0.24]) part(new CylinderGeometry(0.018, 0.018, 2.35, 10), pole, [x, 1.67, z])
  for (const z of [-0.24, 0.24]) part(new CylinderGeometry(0.018, 0.018, 7.2, 10).rotateZ(Math.PI / 2), pole, [-0.6, 2.5, z])
  part(new RoundedBoxGeometry(0.45, 0.62, 2.1, 3, 0.08), trim, [4.42, 0.95, 0])
  const steering = part(new TorusGeometry(0.23, 0.018, 10, 36), rubber, [4.1, 1.36, 0.62])
  steering.rotation.set(0, Math.PI / 2, 0)
  steering.rotateX(-0.9)

  // ---- wheels
  for (const x of AXLES) for (const side of [-1, 1]) {
    part(new CylinderGeometry(ARCH + 0.03, ARCH + 0.03, 0.62, 40, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), liner, [x, AXLE_HEIGHT, side * 0.9])
    part(new CylinderGeometry(ARCH + 0.03, ARCH + 0.03, 0.02, 40, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), liner, [x, AXLE_HEIGHT, side * 0.6])
  }
  const tyre = [[0.29, -0.13], [0.33, -0.15], [0.42, -0.155], [0.475, -0.14], [0.495, -0.115], [TYRE, -0.07], [TYRE, -0.055], [0.484, -0.05], [0.484, -0.04], [TYRE, -0.035],
    [TYRE, 0.035], [0.484, 0.04], [0.484, 0.05], [TYRE, 0.055], [TYRE, 0.07], [0.495, 0.115], [0.475, 0.14], [0.42, 0.155], [0.33, 0.15], [0.29, 0.13]].map(([r, y]) => new Vector2(r, y))
  const disc = new Shape().absarc(0, 0, 0.25, 0, Math.PI * 2)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    disc.holes.push(new Path().absarc(Math.cos(a) * 0.195, Math.sin(a) * 0.195, 0.028, 0, Math.PI * 2))
  }
  const wheels = AXLES.flatMap((x) => [-1, 1].map((side) => {
    const wheel = sub([x, AXLE_HEIGHT, side * 1.05], chassis)
    const face = sub([0, 0, 0], wheel)
    if (side < 0) face.rotation.y = Math.PI
    // The rear pair is dished inwards, the front pair outwards, as on any bus.
    const dish = x > 0 ? 0.1 : 0.02
    part(new LatheGeometry(tyre, 56).rotateX(Math.PI / 2), rubber, [0, 0, 0], face)
    part(new LatheGeometry([[0.24, dish], [0.262, dish + 0.01], [0.275, 0.1], [0.3, 0.135], [0.312, 0.15], [0.318, 0.145]].map(([r, y]) => new Vector2(r, y)), 48).rotateX(Math.PI / 2), metal(0xb9c0ca, 0.38, { side: DoubleSide }), [0, 0, 0], face)
    part(new ExtrudeGeometry(disc, { depth: 0.015, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 20 }), steel, [0, 0, dish - 0.015], face)
    part(new CylinderGeometry(0.28, 0.28, 0.01, 32).rotateX(Math.PI / 2), liner, [0, 0, dish - 0.05], face)
    part(new CylinderGeometry(0.07, 0.085, 0.07, 28).rotateX(Math.PI / 2), trim, [0, 0, dish + 0.035], face)
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * Math.PI * 2
      part(new CylinderGeometry(0.013, 0.013, 0.035, 6).rotateX(Math.PI / 2), chrome, [Math.cos(a) * 0.125, Math.sin(a) * 0.125, dish + 0.02], face)
    }
    fuse(wheel, track)
    return wheel
  }))
  fuse(chassis, track, wheels)

  return {
    group,
    dispose,
    update(dt, t) {
      for (const wheel of wheels) wheel.rotation.z -= dt * 2.4
      // The body rides on its springs; the wheels stay on the road.
      chassis.position.y = -1.55 + Math.sin(t * 5.2) * 0.008 + Math.sin(t * 3.1) * 0.01
      chassis.rotation.x = Math.sin(t * 1.7) * 0.004
    },
  }
}
