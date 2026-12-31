// The model catalogue. Each model fits inside a radius-1 sphere so the world can scale it to the
// size of its DOM anchor.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide,
  ExtrudeGeometry, Group, LatheGeometry, Line, LineBasicMaterial, Mesh, MeshStandardMaterial, Points, PointsMaterial, QuadraticBezierCurve3,
  Shape, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { diploma, medal } from './award-models'
import { soc } from './console-model'
import { desk } from './desk-model'
import { rack, radar } from './devops-models'
import { clamp01, COLORS, enamel, matte, metal, print, sheet, slab, tracker, workshop, type Model } from './kit'
import { feedback } from './feedback-model'
import { drawer } from './file-drawer'
import { firewall } from './firewall-model'
import { distros, languages, logo } from './logo-models'
import type { LogoName } from './logo-paths'
import { marketplace } from './marketplace-model'
import { phishing } from './phishing-model'
import { gauge, phones } from './project-models'
import { bug, bus, chemistry, hacker, terminal } from './scan-models'
import { textbooks } from './textbook-models'
import { cipher, key, shield } from './security-models'
import { bag } from './work-bag'

const profile = (points: [number, number][]) => points.map(([x, y]) => new Vector2(x, y))

// ------------------------------------------------------------------ Earth at night, with traffic leaving India for the world
/** Latitude, longitude. The first is where every link starts. */
const CITIES: [number, number][] = [[15.4, 75], [51.5, 0], [40.7, -74], [35.7, 139.7], [-33.9, 151.2], [1.35, 103.8], [25.2, 55.3], [-1.3, 36.8], [50.1, 8.7], [37.8, -122.4], [-23.5, -46.6]]
const onGlobe = ([lat, lon]: [number, number], radius: number) => {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180
  return new Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)).multiplyScalar(radius)
}

export function globe(isNarrow: boolean): Model {
  const { track, dispose } = tracker()
  const group = new Group()
  const earth = new Group()
  earth.rotation.y = -2.55 // India toward the reader
  group.add(earth)
  const R = 0.8
  const lights = track(new TextureLoader().load('/models/earth-night.webp'))
  lights.colorSpace = SRGBColorSpace
  lights.anisotropy = 8
  const segments = isNarrow ? 64 : 112
  earth.add(new Mesh(track(new SphereGeometry(R, segments, segments / 2)), track(new MeshStandardMaterial({
    color: 0x081a3c, roughness: 0.8, emissive: 0xffffff, emissiveMap: lights, emissiveIntensity: 3,
  }))))
  // The atmosphere glows where we look through the most of it: at the edge of the disc.
  const air = new Mesh(track(new SphereGeometry(R * 1.13, 64, 40)), track(new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; void main() { float k = clamp(dot(n, v), 0.0, 1.0); gl_FragColor = vec4(vec3(0.16, 0.4, 1.0) * pow(k * 1.9, 3.6) * 0.6, 1.0); }',
  })))
  group.add(air)

  const lineMat = track(new LineBasicMaterial({ color: 0x86b2ff, transparent: true, opacity: 0.45 }))
  const from = onGlobe(CITIES[0], R)
  const arcs = CITIES.slice(1).map((city, i) => {
    const to = onGlobe(city, R)
    const middle = from.clone().add(to).normalize().multiplyScalar(R * (1.05 + from.distanceTo(to) * 0.42))
    const curve = new QuadraticBezierCurve3(from, middle, to)
    earth.add(new Line(track(new BufferGeometry().setFromPoints(curve.getPoints(48))), lineMat))
    return { curve, offset: i * 0.37, speed: 0.16 + (i % 3) * 0.05 }
  })
  const positions = new Float32Array(arcs.length * 3)
  const packets = track(new BufferGeometry())
  packets.setAttribute('position', new BufferAttribute(positions, 3))
  earth.add(new Points(packets, track(new PointsMaterial({ color: COLORS.amber, size: 0.03, transparent: true, blending: AdditiveBlending, depthWrite: false }))))
  const at = new Vector3()
  return {
    group,
    dispose,
    update(_, t) {
      arcs.forEach(({ curve, offset, speed }, i) => { curve.getPoint((t * speed + offset) % 1, at).toArray(positions, i * 3) })
      packets.attributes.position.needsUpdate = true
    },
  }
}

// ------------------------------------------------------------------ trophy: a turned gold cup on black marble
export function trophy(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const gold = metal(0xf3b544, 0.17)
  const cup = sub([0, -0.02, 0])
  // Outside of the bowl, over the lip, and back down the inside.
  add(new LatheGeometry(profile([
    [0, -0.36], [0.23, -0.36], [0.25, -0.33], [0.2, -0.3], [0.09, -0.26], [0.055, -0.18], [0.05, -0.1], [0.1, -0.07], [0.1, -0.03], [0.055, 0],
    [0.09, 0.04], [0.2, 0.09], [0.32, 0.2], [0.385, 0.36], [0.4, 0.55], [0.405, 0.76], [0.44, 0.82], [0.445, 0.845], [0.425, 0.85], [0.38, 0.76], [0.37, 0.4], [0.24, 0.16], [0, 0.1],
  ]), 96), gold, [0, 0, 0], cup)
  for (const y of [0.36, 0.7]) add(new TorusGeometry(y > 0.5 ? 0.404 : 0.386, 0.012, 12, 96).rotateX(Math.PI / 2), gold, [0, y, 0], cup)
  for (const side of [-1, 1]) {
    const bend = new CatmullRomCurve3([[0.39, 0.7], [0.56, 0.76], [0.66, 0.62], [0.6, 0.42], [0.46, 0.28], [0.34, 0.24]].map(([x, y]) => new Vector3(x * side, y, 0)))
    add(new TubeGeometry(bend, 64, 0.03, 18), gold, [0, 0, 0], cup)
  }
  const marble = enamel(0xffffff, {
    roughness: 0.3,
    map: track(print(512, 256, (ctx) => {
      ctx.fillStyle = '#0c0e14'
      ctx.fillRect(0, 0, 512, 256)
      for (let i = 0; i < 26; i++) {
        ctx.strokeStyle = `rgba(214,222,238,${0.05 + (i % 5) * 0.035})`
        ctx.lineWidth = 0.6 + (i % 3)
        ctx.beginPath()
        let x = (i * 97) % 512, y = 0
        ctx.moveTo(x, y)
        while (y < 256) { x += Math.sin(i * 5 + y * 0.05) * 16; y += 14; ctx.lineTo(x, y) }
        ctx.stroke()
      }
    })),
  })
  add(new RoundedBoxGeometry(0.64, 0.12, 0.64, 5, 0.02), marble, [0, -0.45, 0])
  add(new RoundedBoxGeometry(0.76, 0.24, 0.76, 5, 0.025), marble, [0, -0.63, 0])
  add(slab(0.4, 0.12, 0.014, 0.012, 0.004), gold, [0, -0.63, 0.385])
  group.position.y = -0.05
  return { group, dispose }
}

// ------------------------------------------------------------------ an open hard drive, still reading
export function database(): Model {
  const { group, add, sub, dispose } = workshop()
  const alloy = metal(0xa9b1bf, 0.4)
  const mirror = metal(0xf2f5fa, 0.05, { roughnessMap: null, bumpMap: null })
  const board = sub()
  board.rotation.set(-0.5, 0.35, 0.1)
  add(slab(1.14, 1.56, 0.16, 0.07, 0.02), alloy, [0, 0, -0.06], board)
  add(slab(1.04, 1.46, 0.03, 0.05, 0.01), metal(0x3d4452, 0.5), [0, 0, 0.03], board)
  for (const [x, y] of [[-0.5, 0.71], [0.5, 0.71], [-0.5, -0.71], [0.5, -0.71], [0.5, 0], [-0.5, 0]]) add(new CylinderGeometry(0.028, 0.028, 0.03, 6).rotateX(Math.PI / 2), alloy, [x, y, 0.05], board)
  const disc = sub([0, 0.2, 0.07], board)
  add(new CylinderGeometry(0.49, 0.49, 0.012, 128).rotateX(Math.PI / 2), mirror, [0, 0, 0], disc)
  add(new CylinderGeometry(0.15, 0.15, 0.05, 64).rotateX(Math.PI / 2), alloy, [0, 0, 0.01], disc)
  for (let i = 0; i < 6; i++) add(new CylinderGeometry(0.018, 0.018, 0.06, 6).rotateX(Math.PI / 2), metal(0x596273), [Math.cos((i * Math.PI) / 3) * 0.1, Math.sin((i * Math.PI) / 3) * 0.1, 0.01], disc)
  const arm = sub([0.36, -0.46, 0.1], board)
  const beam = new Shape(profile([[-0.07, -0.08], [0.07, -0.08], [0.055, 0.12], [0.016, 0.66], [-0.016, 0.66], [-0.055, 0.12]]))
  add(new ExtrudeGeometry(beam, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }), alloy, [0, 0, 0], arm)
  add(new CylinderGeometry(0.09, 0.09, 0.06, 48).rotateX(Math.PI / 2), alloy, [0, 0, 0.01], arm)
  add(new BoxGeometry(0.05, 0.05, 0.012), matte(0x14171e), [0, 0.67, 0], arm)
  add(slab(0.44, 0.34, 0.05, 0.05, 0.01), metal(0x788294, 0.35), [0.22, -0.52, 0.06], board)
  return {
    group,
    dispose,
    update(_, t) {
      disc.rotation.z = -t * 9
      arm.rotation.z = 0.42 + Math.sin(t * 2.1) * 0.14 + Math.sin(t * 7.3) * 0.05
    },
  }
}

// ------------------------------------------------------------------ envelope: opens as it reaches the reader
export function envelope(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const W = 1.62, H = 1.06
  const paper = matte(0xd3c4a4, { side: DoubleSide, roughness: 0.95 })
  const lining = matte(0x1d3a78, { side: DoubleSide, roughness: 0.95 })
  const fold = (points: [number, number][]) =>
    new ExtrudeGeometry(new Shape(profile(points)), { depth: 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 })
  add(slab(W, H, 0.014, 0.012, 0.004), paper, [0, 0, -0.045])
  add(sheet(W - 0.03, H - 0.03, 0.01), lining, [0, 0, -0.036])
  // Side flaps under the bottom one, as a real envelope is folded.
  add(fold([[-W / 2, H / 2], [-0.02, -0.04], [-W / 2, -H / 2]]), paper, [0, 0, 0.028])
  add(fold([[W / 2, H / 2], [0.02, -0.04], [W / 2, -H / 2]]), paper, [0, 0, 0.028])
  add(fold([[-W / 2, -H / 2], [-0.08, 0.03], [0.08, 0.03], [W / 2, -H / 2]]), paper, [0, 0, 0.038])

  const flap = sub([0, H / 2, 0.052])
  add(fold([[-W / 2, 0], [W / 2, 0], [0.07, -0.63], [-0.07, -0.63]]), paper, [0, 0, 0], flap)
  // Sealing wax, pressed with a stamp: an uneven puddle with a sunken, engraved middle.
  const puddle = new Shape(Array.from({ length: 56 }, (_, i) => {
    const a = (i / 56) * Math.PI * 2, r = 0.135 + Math.sin(a * 3 + 1) * 0.008 + Math.sin(a * 7) * 0.005
    return new Vector2(Math.cos(a) * r, Math.sin(a) * r)
  }))
  const stamp = track(print(256, 256, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = ctx.fillStyle = '#000'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(128, 128, 112, 0, Math.PI * 2)
    ctx.stroke()
    ctx.font = '700 92px "Geist Mono Variable", ui-monospace, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('</>', 128, 134)
  }))
  stamp.colorSpace = ''
  const wax = enamel(0xa32020, { roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.25 })
  add(new ExtrudeGeometry(puddle, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 6 }), wax, [0, -0.56, 0.02], flap)
  add(sheet(0.23, 0.23, 0.114), enamel(0xa32020, { roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.25, bumpMap: stamp, bumpScale: 5 }), [0, -0.56, 0.0595], flap)

  const letter = sub()
  const writing = track(print(900, 600, (ctx) => {
    ctx.fillStyle = '#fbf8f0'
    ctx.fillRect(0, 0, 900, 600)
    ctx.fillStyle = '#1d2a4a'
    ctx.font = '600 58px "Geist Variable", system-ui, sans-serif'
    ctx.fillText('Hello!', 70, 112)
    ctx.fillStyle = '#7d879b'
    for (let i = 0; i < 7; i++) for (let x = 70, k = i * 3; x < [830, 800, 830, 560, 830, 790, 420][i]; k++) {
      const word = 34 + ((k * 37) % 62)
      ctx.fillRect(x, 172 + i * 52, word, 9)
      x += word + 16
    }
  }))
  add(sheet(W - 0.12, H - 0.08, 0.008), matte(0xdedbd2, { map: writing, side: DoubleSide, roughness: 0.95 }), [0, 0, 0], letter)
  group.position.y = -0.2

  let open = 0
  return {
    group,
    dispose,
    update(dt, t, p) {
      open += (clamp01((p - 0.12) / 0.2) - open) * Math.min(1, dt * 3)
      const lift = clamp01(open * 2)
      flap.rotation.x = -lift * 3.05 // over the top, to rest behind the letter
      flap.position.z = 0.052 - lift * 0.1
      const rise = Math.max(0, open * 2 - 1)
      letter.position.set(0, rise * 0.6 + Math.sin(t * 1.4) * 0.012 * rise, 0)
    },
  }
}

const BUILDERS = {
  bag, bug, bus, chemistry, cipher, database, desk, diploma, distros, drawer, envelope, feedback, firewall, gauge, hacker, key, languages, marketplace,
  medal1: () => medal(1), medal2: () => medal(2), medal3: () => medal(3),
  phishing, phones, rack, radar, shield, soc, terminal, trophy, textbooks,
}
export type ModelType = keyof typeof BUILDERS | `logo-${LogoName}`

export function createModel(type: ModelType, seed = 1): Model {
  if (type in BUILDERS) return BUILDERS[type as keyof typeof BUILDERS](seed)
  return logo(type.slice('logo-'.length) as LogoName)
}
