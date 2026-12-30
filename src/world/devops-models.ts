// DevOps models: the machines behind shipping software.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, CircleGeometry, Color, Curve, CylinderGeometry, DoubleSide, InstancedMesh, LatheGeometry,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Object3D,
} from 'three'
import { COLORS, glass, glow, matte, metal, MONO, print, seeded, workshop, type Model } from './kit'

// ------------------------------------------------------------------ server rack with live status lights
export function rack(seed = 1): Model {
  const { group, add, track, dispose } = workshop()
  const rand = seeded(seed)
  const UNITS = 9, LEDS = 6
  const steel = matte(0x1a1f2a, { metalness: 0.7, roughness: 0.5 })
  add(new BoxGeometry(0.9, 1.72, 0.74), steel)
  // Server fronts: drive bays with latches on the left, a perforated grille on the right.
  const front = track(print(768, 1536, (ctx) => {
    ctx.fillStyle = '#0a0d13'
    ctx.fillRect(0, 0, 768, 1536)
    const h = 1536 / UNITS
    for (let u = 0; u < UNITS; u++) {
      const y = u * h
      ctx.fillStyle = '#2b323f'
      ctx.fillRect(8, y + 7, 752, h - 14)
      ctx.fillStyle = '#465063'
      ctx.fillRect(8, y + 7, 752, 4)
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = '#12161f'
        ctx.fillRect(150 + b * 70, y + 26, 62, h - 52)
        ctx.fillStyle = '#5d687c'
        ctx.fillRect(156 + b * 70, y + h - 52, 50, 12)
      }
      ctx.fillStyle = '#07090e'
      for (let r = 0; r < 9; r++) for (let c = 0; c < 17; c++) {
        ctx.beginPath()
        ctx.arc(522 + c * 13 + (r % 2) * 6.5, y + 34 + r * 12.5, 4.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }))
  add(new BoxGeometry(0.8, 1.64, 0.02), matte(0xffffff, { map: front, metalness: 0.55, roughness: 0.5 }), [0, 0, 0.372])
  const rail = metal(0x8a94a6, 0.38)
  for (const x of [-0.43, 0.43]) add(new BoxGeometry(0.035, 1.68, 0.03), rail, [x, 0, 0.375])
  const leds = new InstancedMesh(track(new CylinderGeometry(0.0085, 0.0085, 0.008, 12).rotateX(Math.PI / 2)), track(new MeshBasicMaterial({ toneMapped: false })), UNITS * LEDS)
  const m = new Matrix4()
  for (let u = 0; u < UNITS; u++) for (let l = 0; l < LEDS; l++) leds.setMatrixAt(u * LEDS + l, m.setPosition(-0.365 + (l % 3) * 0.034, 0.755 - u * (1.64 / UNITS) - Math.floor(l / 3) * 0.05, 0.385))
  group.add(leds)
  const palette = [COLORS.green, COLORS.signal, COLORS.amber, 0x122244].map((c) => new Color(c))
  for (let i = 0; i < UNITS * LEDS; i++) leds.setColorAt(i, palette[i % palette.length])
  let next = 0
  return {
    group,
    dispose: () => { leds.dispose(); dispose() },
    update(_, t) {
      if (t < next) return
      next = t + 0.16
      for (let i = 0; i < UNITS * LEDS; i++) if (rand() < 0.35) leds.setColorAt(i, palette[Math.floor(rand() * palette.length)])
      if (leds.instanceColor) leds.instanceColor.needsUpdate = true
    },
  }
}

// ------------------------------------------------------------------ DevOps loop: plan, build, test, deploy, monitor, repeat
class InfinityCurve extends Curve<Vector3> {
  getPoint(u: number, target = new Vector3()) {
    const a = u * Math.PI * 2
    const d = 1 + Math.sin(a) ** 2
    return target.set((Math.cos(a) / d) * 0.98, ((Math.sin(a) * Math.cos(a)) / d) * 1.25, Math.sin(a) * 0.14)
  }
}

const FORWARD = new Vector3(0, 0, 1)

export function pipeline(): Model {
  const { group, add, sub, dispose } = workshop()
  const curve = new InfinityCurve()
  const tube = new TubeGeometry(curve, 260, 0.062, 28, true)
  // Anodised metal: blue on the development side of the loop, amber on the operations side.
  const position = tube.attributes.position as BufferAttribute
  const colors = new Float32Array(position.count * 3)
  const dev = new Color(0x2f6fe8), ops = new Color(0xe59a35), mix = new Color()
  for (let i = 0; i < position.count; i++) mix.lerpColors(dev, ops, Math.min(1, Math.max(0, position.getX(i) * 2.2 + 0.5))).toArray(colors, i * 3)
  tube.setAttribute('color', new BufferAttribute(colors, 3))
  add(tube, metal(0xffffff, 0.26, { vertexColors: true }))

  const ahead = new Vector3()
  const ride = (part: Object3D, u: number) => {
    curve.getPoint(u, part.position)
    curve.getPoint((u + 0.004) % 1, ahead).sub(part.position).normalize()
    part.quaternion.setFromUnitVectors(FORWARD, ahead)
  }
  // Eight stages, each a machined coupling with a status ring.
  const STAGES = 8
  const steel = metal(0xdfe4ec, 0.2)
  const section = [[0.06, -0.075], [0.092, -0.075], [0.098, -0.068], [0.098, -0.026], [0.088, -0.018], [0.088, 0.018], [0.098, 0.026], [0.098, 0.068], [0.092, 0.075], [0.06, 0.075]].map(([x, y]) => new Vector2(x, y))
  const coupling = new LatheGeometry(section, 56).rotateX(Math.PI / 2)
  const lamp = new TorusGeometry(0.089, 0.009, 12, 56)
  const stages = Array.from({ length: STAGES }, (_, i) => {
    const joint = sub()
    ride(joint, (i + 0.5) / STAGES)
    add(coupling, steel, [0, 0, 0], joint)
    const light = glow(COLORS.green, 0.1)
    add(lamp, light, [0, 0, 0], joint)
    return light
  })
  // Releases travel the pipe as rings of light.
  const pulse = new TorusGeometry(0.064, 0.007, 10, 48)
  const light = glow(COLORS.ice, 2.4)
  const releases = Array.from({ length: 5 }, () => {
    const rider = sub()
    for (const z of [-0.018, 0, 0.018]) add(pulse, light, [0, 0, z], rider)
    return rider
  })
  return {
    group,
    dispose,
    update(_, t) {
      const lap = (t * 0.09) % 1
      releases.forEach((rider, i) => ride(rider, (lap + i / releases.length) % 1))
      // Each stage lights up as a release passes through it.
      stages.forEach((lampLight, i) => {
        const gap = (((lap * releases.length - ((i + 0.5) / STAGES) * releases.length) % 1) + 1) % 1
        lampLight.emissiveIntensity = 0.08 + Math.max(0, 1 - gap * 2.4) * 2.6
      })
    },
  }
}

// ------------------------------------------------------------------ radar scope: a phosphor tube in a steel bezel
export function radar(seed = 1): Model {
  const { group, add, sub, track, dispose } = workshop()
  const rand = seeded(seed)
  const R = 0.8
  const dish = sub()
  dish.rotation.x = -0.35
  const section = [[0.79, 0], [0.82, 0.07], [0.88, 0.1], [0.96, 0.08], [0.98, 0], [0.96, -0.2], [0.7, -0.26], [0, -0.26]].map(([x, y]) => new Vector2(x, y))
  add(new LatheGeometry(section, 96).rotateX(Math.PI / 2), metal(0x7e899b, 0.36, { side: DoubleSide }), [0, 0, 0], dish)
  for (let i = 0; i < 8; i++) add(new CylinderGeometry(0.02, 0.02, 0.02, 6).rotateX(Math.PI / 2), metal(), [Math.cos((i * Math.PI) / 4) * 0.89, Math.sin((i * Math.PI) / 4) * 0.89, 0.1], dish)
  const scale = track(print(1024, 1024, (ctx) => {
    ctx.fillStyle = '#03130b'
    ctx.fillRect(0, 0, 1024, 1024)
    ctx.translate(512, 512)
    ctx.strokeStyle = ctx.fillStyle = 'rgba(94,240,143,0.55)'
    ctx.lineWidth = 2.5
    for (const r of [120, 240, 360, 480]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke() }
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2, inner = i % 18 === 0 ? 0 : i % 3 === 0 ? 452 : 466
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner); ctx.lineTo(Math.cos(a) * 480, Math.sin(a) * 480); ctx.stroke()
      if (i % 6) continue
      ctx.font = `500 26px ${MONO}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String((i * 5 + 90) % 360).padStart(3, '0'), Math.cos(a) * 424, Math.sin(a) * 424)
    }
  }))
  add(new CircleGeometry(R, 96), new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: scale, roughness: 0.4 }), [0, 0, 0.005], dish)
  // The beam: a wedge that fades out behind its leading edge.
  const WEDGE = 32
  const wedge = new CircleGeometry(R * 0.94, WEDGE, 0, 1.3)
  const shade = new Float32Array((WEDGE + 2) * 3)
  for (let i = 0; i <= WEDGE; i++) new Color(0x5ef08f).multiplyScalar((i / WEDGE) ** 1.6 * 0.8).toArray(shade, (i + 1) * 3)
  wedge.setAttribute('color', new BufferAttribute(shade, 3))
  const beam = add(wedge, new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false }), [0, 0, 0.02], dish)
  const dot = track(new SphereGeometry(0.018, 16, 12))
  const blips = Array.from({ length: 7 }, (_, i) => {
    const mat = track(new MeshBasicMaterial({ color: i % 3 ? 0x9dffc0 : COLORS.amber, transparent: true, toneMapped: false }))
    const angle = rand() * Math.PI * 2, r = (0.25 + rand() * 0.6) * R
    const mesh = new Mesh(dot, mat)
    mesh.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0.03)
    mesh.scale.z = 0.3
    dish.add(mesh)
    return { mat, angle }
  })
  const dome = add(new SphereGeometry(R, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), glass(), [0, 0, 0.04], dish)
  dome.scale.z = 0.12
  return {
    group,
    dispose,
    update(_, t) {
      const lead = t * 1.1
      beam.rotation.z = lead - 1.3
      for (const b of blips) {
        const since = (((lead - b.angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
        b.mat.opacity = Math.max(0.08, 1 - since / 4)
      }
    },
  }
}
