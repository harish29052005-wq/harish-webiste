// The working day: a leather satchel with brass buckles, its luggage tag swinging from the handle.
import {
  BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, InstancedMesh, MathUtils, Matrix4,
  MeshStandardMaterial, Path, Quaternion, RepeatWrapping, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, Vector3,
} from 'three'
import { fuse, matte, metal, roundedRect, slab, workshop, type Model } from './kit'

/** Half width, half height and half depth of the body. */
const BODY = [0.8, 0.52, 0.25] as const
/** How square the body is: 1 is an egg, 0 a box. */
const SOFTNESS = 0.3
const TILE = 0.75

/** A body of soft leather: a box with full, rounded sides. */
function pouch() {
  const geometry = new SphereGeometry(1, 80, 52)
  const position = geometry.attributes.position, uv = geometry.attributes.uv
  const at = new Vector3()
  const square = (v: number, power: number) => Math.sign(v) * Math.abs(v) ** power
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i)
    const across = Math.hypot(at.x, at.z) || 1e-6
    const ring = across ** SOFTNESS
    at.set(square(at.x / across, SOFTNESS) * ring * BODY[0], square(at.y, SOFTNESS) * BODY[1], square(at.z / across, SOFTNESS * 1.5) * ring * BODY[2])
    position.setXYZ(i, at.x, at.y, at.z)
    uv.setXY(i, (at.x - Math.sign(at.x) * at.z) / TILE, (at.y - at.z * 0.5) / TILE)
  }
  geometry.computeVertexNormals()
  return geometry
}

/** A strip of leather of a given thickness, laid along a side-on (y, z) path. `halfWidth` shapes its edges. */
export function strip(path: CatmullRomCurve3, thickness: number, halfWidth: (left: number) => number, x = 0, steps = 48, columns = 10) {
  const length = path.getLength()
  const points: number[] = [], uvs: number[] = [], index: number[] = []
  const row = (columns + 1) * 2
  for (let j = 0; j <= steps; j++) {
    const at = path.getPointAt(j / steps), along = path.getTangentAt(j / steps)
    const s = (j / steps) * length
    const w = halfWidth(length - s)
    for (const side of [1, 0]) {
      for (let i = 0; i <= columns; i++) {
        const u = (i / columns) * 2 - 1
        // Edges are pared thinner, as a leatherworker would.
        const lift = side * thickness * (1 - Math.max(0, Math.abs(u) - 0.94) * 6)
        points.push(x + u * w, at.y + along.z * lift, at.z - along.y * lift)
        uvs.push((x + u * w) / TILE, -s / TILE)
      }
    }
  }
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, a, c, d)
  for (let j = 0; j < steps; j++) {
    const a = j * row, b = a + row
    for (let i = 0; i < columns; i++) {
      quad(a + i, b + i, b + i + 1, a + i + 1)
      quad(a + columns + 1 + i, a + columns + 2 + i, b + columns + 2 + i, b + columns + 1 + i)
    }
    quad(a, a + columns + 1, b + columns + 1, b)
    quad(a + columns, b + columns, b + row - 1, a + row - 1)
  }
  for (const j of [0, steps]) for (let i = 0; i < columns; i++) {
    const a = j * row + i, b = a + columns + 1
    if (j) quad(a, b, b + 1, a + 1)
    else quad(a, a + 1, b + 1, b)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export const sideOn = (points: [number, number][]) => new CatmullRomCurve3(points.map(([y, z]) => new Vector3(0, y, z)), false, 'centripetal')

export function bag(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const loader = new TextureLoader()
  const loads: Promise<unknown>[] = []
  const skin = (part: string) => {
    let done = () => {}
    loads.push(new Promise<void>((resolve) => { done = resolve }))
    const texture = track(loader.load(`/models/leather-${part}.webp`, done, undefined, done))
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.anisotropy = 8
    return texture
  }
  const map = skin('diff')
  map.colorSpace = SRGBColorSpace
  const normalMap = skin('nor')
  const leather = (color: number) => new MeshStandardMaterial({ map, normalMap, normalScale: new Vector2(1.3, 1.3), color, roughness: 0.5 })
  const hide = leather(0xffd9b8)
  const trim = leather(0xb98a68)
  const brass = metal(0xd9a853, 0.24, { bumpScale: 0.06 })
  const hole = matte(0x1c0f07)
  const thread = matte(0xe9cf9f)

  const pose = sub([0, -0.17, 0])
  pose.rotation.set(0.16, -0.42, 0)
  add(pouch(), hide, [0, 0, 0], pose)

  // The flap comes from the back, over the top and down the front, its corners cut round.
  const over: [number, number][] = [[0.2, -0.262], [0.42, -0.25], [0.51, -0.17], [0.535, 0], [0.51, 0.17], [0.42, 0.25], [0.2, 0.268], [0, 0.272], [-0.16, 0.27]]
  const CORNER = 0.24
  const flapWidth = (left: number) => {
    if (left < CORNER) return 0.8 - CORNER + Math.sqrt(CORNER ** 2 - (CORNER - left) ** 2)
    return 0.8 - MathUtils.smoothstep(left, 0.95, 1.35) * 0.16 // narrower behind, where it is sewn to the back
  }
  const flap = sideOn(over)
  add(strip(flap, 0.02, flapWidth), hide, [0, 0, 0], pose)

  // Two straps hold it shut, each through a brass buckle.
  const onTop = (lift: number): [number, number][] => over.map(([y, z]) => [y + (Math.abs(z) < 0.2 ? lift : 0), z + (z > 0.2 ? lift : z < -0.2 ? -lift : 0)])
  const strapPath = sideOn([...onTop(0.021), [-0.3, 0.285], [-0.37, 0.283]])
  const tip = (left: number) => (left < 0.06 ? 0.062 * Math.sqrt(Math.max(0.02, 1 - (1 - left / 0.06) ** 2)) : 0.062)
  const frame = roundedRect(0.19, 0.15, 0.028)
  frame.holes.push(new Path(roundedRect(0.142, 0.1, 0.014).getPoints(6)))
  const buckle = track(new ExtrudeGeometry(frame, { depth: 0.012, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 4, curveSegments: 10 }))
  for (const x of [-0.44, 0.44]) {
    add(strip(strapPath, 0.017, tip, x, 64, 4), trim, [0, 0, 0], pose)
    add(buckle, brass, [x, -0.2, 0.3], pose)
    const prong = add(new CylinderGeometry(0.009, 0.007, 0.13, 12), brass, [x, -0.2, 0.327], pose)
    prong.rotation.x = 0.06
    // The loop that keeps the end of the strap down.
    add(slab(0.15, 0.034, 0.02, 0.008, 0.006), trim, [x, -0.31, 0.306], pose)
    for (const y of [-0.02, 0.05, 0.12]) add(new CylinderGeometry(0.009, 0.009, 0.004, 14).rotateX(Math.PI / 2), hole, [x, y, 0.311], pose)
  }

  // Handle: a rolled grip between two brass rings.
  const grip = new CatmullRomCurve3([[-0.27, 0.58], [-0.25, 0.7], [-0.15, 0.785], [0, 0.81], [0.15, 0.785], [0.25, 0.7], [0.27, 0.58]].map(([x, y]) => new Vector3(x, y, 0)))
  const handle = track(rolled(grip))
  add(handle, trim, [0, 0, 0], pose)
  const ring = track(new TorusGeometry(0.042, 0.011, 14, 36))
  for (const x of [-0.27, 0.27]) {
    add(ring, brass, [x, 0.585, 0], pose)
    add(slab(0.13, 0.1, 0.02, 0.02, 0.006).rotateX(-Math.PI / 2), trim, [x, 0.562, 0], pose)
    for (const z of [-0.032, 0.032]) add(new SphereGeometry(0.011, 14, 10), brass, [x + Math.sign(x) * 0.045, 0.573, z], pose)
  }
  for (const x of [-0.62, 0.62]) for (const z of [-0.14, 0.14]) add(new SphereGeometry(0.035, 20, 12), brass, [x, -0.515, z], pose)

  // Stitching: along the flap, both straps and the pocket below.
  const seams: Vector3[][] = []
  const seam = (path: CatmullRomCurve3, x: (left: number) => number, lift: number, from: number, to = 1) => {
    const length = path.getLength(), count = 150
    seams.push(Array.from({ length: count + 1 }, (_, i) => {
      const u = from + (i / count) * (to - from)
      const at = path.getPointAt(u), along = path.getTangentAt(u)
      return new Vector3(x(length * (1 - u)), at.y + along.z * lift, at.z - along.y * lift)
    }))
  }
  for (const side of [-1, 1]) {
    seam(flap, (left) => side * (flapWidth(Math.max(0, left - 0.035)) - 0.035), 0.021, 0.1, 0.972)
    for (const x of [-0.44, 0.44]) for (const edge of [-1, 1]) seam(strapPath, () => x + edge * 0.05, 0.0185, 0.1, 0.69)
  }
  const hem = flap.getPointAt(0.972)
  for (const [a, b] of [[-0.56, -0.52], [-0.36, 0.36], [0.52, 0.56]]) seams.push([new Vector3(a, hem.y, hem.z + 0.021), new Vector3(b, hem.y, hem.z + 0.021)])
  const stitches = lay(seams, 0.03)
  const yarn = track(new InstancedMesh(track(new CapsuleGeometry(0.0042, 0.015, 1, 5)), track(thread), stitches.length))
  stitches.forEach((m, i) => yarn.setMatrixAt(i, m))
  pose.add(yarn)

  // A luggage tag, hung from the right-hand ring.
  const tag = sub([0.27, 0.56, 0.04], pose)
  const cord = new CatmullRomCurve3([[0, 0, 0], [0.03, -0.02, 0.14], [0.03, -0.09, 0.262], [0.02, -0.18, 0.3]].map(([x, y, z]) => new Vector3(x, y, z)))
  add(rolled(cord, 0.011), trim, [0, 0, 0], tag)
  const card = sub([0.02, -0.17, 0.302], tag)
  add(slab(0.16, 0.25, 0.018, 0.035, 0.006), trim, [0, -0.11, 0], card)
  add(slab(0.112, 0.15, 0.006, 0.012, 0.002), matte(0xefe6d2), [0, -0.135, 0.01], card)
  add(new TorusGeometry(0.016, 0.005, 10, 24), brass, [0, -0.015, 0.011], card)
  fuse(pose, track, [card])

  return {
    group,
    dispose,
    ready: Promise.all(loads),
    update(_, t) {
      card.rotation.set(Math.max(0, Math.sin(t * 1.7)) * 0.05, 0, Math.sin(t * 1.7) * 0.13)
      pose.rotation.y = -0.42 + Math.sin(t * 0.5) * 0.12
    },
  }
}

/** Leather rolled round a cord. */
function rolled(curve: CatmullRomCurve3, radius = 0.034) {
  const rings = 60, sides = 18
  const frames = curve.computeFrenetFrames(rings)
  const points: number[] = [], uvs: number[] = [], index: number[] = []
  const at = new Vector3()
  for (let j = 0; j <= rings; j++) {
    curve.getPointAt(j / rings, at)
    // Fuller in the middle, where the hand goes.
    const r = radius * (0.72 + 0.28 * Math.sin((j / rings) * Math.PI))
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2
      const p = at.clone().addScaledVector(frames.normals[j], Math.cos(a) * r).addScaledVector(frames.binormals[j], Math.sin(a) * r)
      points.push(p.x, p.y, p.z)
      uvs.push((i / sides) * 0.3, (j / rings) * 1.1)
      if (j === rings || i === sides) continue
      const k = j * (sides + 1) + i
      index.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** One matrix per stitch, evenly spaced along each seam. */
function lay(seams: Vector3[][], spacing: number) {
  const up = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1)
  return seams.flatMap((points) => {
    const curve = new CatmullRomCurve3(points)
    const count = Math.floor(curve.getLength() / spacing)
    return Array.from({ length: count }, (_, i) => {
      const u = (i + 0.5) / count
      return new Matrix4().compose(curve.getPointAt(u), new Quaternion().setFromUnitVectors(up, curve.getTangentAt(u)), one)
    })
  })
}
