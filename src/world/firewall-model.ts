// Cyber security: a firewall and its switch in a small rack, patched together and filtering live traffic.
import {
  CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { enamel, fuse, glass, glow, matte, metal, MONO, print, seeded, sheet, slab, workshop, type Model } from './kit'

const WIDTH = 1.36, UNIT = 0.35, DEPTH = 0.72
const FRONT = DEPTH / 2
const PORTS = 8
const CABLES = [0x2f74ff, 0xf2b25c, 0x2f74ff, 0x33b873, 0x2f74ff, 0xd8433f, 0xf2b25c, 0x2f74ff]
const portX = (i: number) => -0.5 + i * 0.143

function drawStatus(ctx: CanvasRenderingContext2D, step: number) {
  ctx.fillStyle = '#041022'
  ctx.fillRect(0, 0, 640, 240)
  // A shield with a tick.
  ctx.fillStyle = '#5ef08f'
  ctx.beginPath()
  ctx.moveTo(92, 36)
  ctx.lineTo(152, 60)
  ctx.bezierCurveTo(154, 130, 134, 176, 92, 204)
  ctx.bezierCurveTo(50, 176, 30, 130, 32, 60)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#041022'
  ctx.lineWidth = 15
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(64, 120)
  ctx.lineTo(86, 144)
  ctx.lineTo(122, 94)
  ctx.stroke()
  ctx.fillStyle = '#eaf1ff'
  ctx.font = `600 56px ${MONO}`
  ctx.fillText('Protected', 190, 88)
  ctx.fillStyle = '#9db4e0'
  ctx.font = `500 35px ${MONO}`
  ctx.fillText(`${(1284 + Math.floor(step / 6)).toLocaleString('en')} blocked`, 190, 138)
  // Traffic: blue is let through, red is stopped.
  for (let i = 0; i < 27; i++) {
    const n = i + step
    const height = 12 + ((n * 37) % 11) * 3.4
    ctx.fillStyle = (n * 13) % 9 === 0 ? '#ff5a52' : '#4d8dff'
    ctx.fillRect(190 + i * 15.5, 214 - height, 10, height)
  }
}

export function firewall(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const rand = seeded(7)
  const pose = sub()
  pose.rotation.set(0.22, -0.42, 0)
  const frame = matte(0x1b2130, { metalness: 0.7, roughness: 0.45 })
  const steel = metal(0xc3cad6, 0.28)
  const face = metal(0x3b4456, 0.4)
  const dark = matte(0x06080d, { roughness: 0.5 })
  const accent = enamel(0x1f5fe0)

  for (const y of [-0.62, 0.62]) add(new RoundedBoxGeometry(WIDTH + 0.14, 0.05, DEPTH + 0.04, 4, 0.016), frame, [0, y, 0], pose)
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) add(new RoundedBoxGeometry(0.06, 1.22, 0.05, 3, 0.012), frame, [x * (WIDTH / 2 + 0.035), 0, z * (FRONT - 0.03)], pose)
    for (const z of [-0.24, 0.24]) add(new CylinderGeometry(0.05, 0.06, 0.05, 28), dark, [x * 0.56, -0.67, z], pose)
  }

  // Three units, screwed to the posts.
  for (const y of [0.4, 0, -0.4]) {
    add(new RoundedBoxGeometry(WIDTH - 0.04, UNIT, DEPTH - 0.06, 3, 0.012), frame, [0, y, -0.02], pose)
    add(slab(WIDTH + 0.12, UNIT, 0.024, 0.014, 0.005), face, [0, y, FRONT], pose)
    for (const x of [-1, 1]) for (const dy of [-0.11, 0.11]) add(new SphereGeometry(0.019, 16, 10).scale(1, 1, 0.5), steel, [x * (WIDTH / 2 + 0.028), y + dy, FRONT + 0.014], pose)
  }

  // Firewall: status screen, a vent, a blue stripe and the power button.
  const front = FRONT + 0.013
  let ctx!: CanvasRenderingContext2D
  const status: CanvasTexture = track(print(640, 240, (c) => { ctx = c }))
  add(slab(0.76, 0.3, 0.02, 0.018, 0.005), dark, [-0.24, 0.4, front], pose)
  add(sheet(0.715, 0.268, 0.01), new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: status, emissiveIntensity: 1.2, roughness: 0.5 }), [-0.24, 0.4, front + 0.0115], pose)
  const gloss = glass()
  gloss.opacity = 0.16
  add(sheet(0.715, 0.268, 0.01), gloss, [-0.24, 0.4, front + 0.014], pose)
  add(slab(0.026, 0.27, 0.012, 0.006, 0.003), accent, [0.2, 0.4, front], pose)
  for (let i = 0; i < 7; i++) add(new RoundedBoxGeometry(0.2, 0.011, 0.006, 1, 0.0025), dark, [0.35, 0.31 + i * 0.03, front], pose)
  add(new TorusGeometry(0.045, 0.009, 12, 40), steel, [0.55, 0.4, front + 0.004], pose)
  add(new CylinderGeometry(0.035, 0.035, 0.012, 32).rotateX(Math.PI / 2), glow(0x5ef08f, 1.3), [0.55, 0.4, front + 0.002], pose)

  // The switch has two rows of ports; the panel below, one. Cables join them.
  const port = (x: number, y: number) => {
    add(new RoundedBoxGeometry(0.122, 0.106, 0.018, 2, 0.006), steel, [x, y, front], pose)
    add(new RoundedBoxGeometry(0.09, 0.074, 0.008, 1, 0.003), dark, [x, y, front + 0.0065], pose)
  }
  const boot = track(new RoundedBoxGeometry(0.07, 0.056, 0.085, 3, 0.012))
  const jackets = new Map([...new Set(CABLES)].map((c) => [c, matte(c, { roughness: 0.55 })]))
  for (let i = 0; i < PORTS; i++) {
    const x = portX(i)
    for (const y of [0.075, -0.075, -0.36]) port(x, y)
    const jacket = jackets.get(CABLES[i])!
    // Each cable bows forward under its own weight, never quite like its neighbour.
    const out = 0.15 + rand() * 0.07, lean = (rand() - 0.5) * 0.06
    const cable = new CatmullRomCurve3([
      [x, -0.075, front + 0.07], [x + lean * 0.3, -0.1, front + out], [x + lean, -0.24, front + out + 0.035], [x + lean * 0.3, -0.35, front + out - 0.01], [x, -0.36, front + 0.07],
    ].map(([a, b, c]) => new Vector3(a, b, c)))
    add(new TubeGeometry(cable, 36, 0.0175, 12), jacket, [0, 0, 0], pose)
    for (const y of [-0.075, -0.36]) add(boot, jacket, [x, y, front + 0.045], pose)
  }
  fuse(pose, track)

  // Link lights over every port, and a column at the right-hand end.
  const spots: [number, number][] = []
  for (let i = 0; i < PORTS; i++) for (const y of [0.146, -0.004]) for (const dx of [-0.032, 0.032]) spots.push([portX(i) + dx, y])
  for (let i = 0; i < 5; i++) spots.push([0.61, 0.1 - i * 0.05])
  const leds = track(new InstancedMesh(track(new SphereGeometry(0.0095, 10, 8)), track(new MeshBasicMaterial({ toneMapped: false })), spots.length))
  const at = new Matrix4()
  spots.forEach(([x, y], i) => leds.setMatrixAt(i, at.makeTranslation(x, y, front + 0.006)))
  pose.add(leds)
  const tones = [0x5ef08f, 0x5ef08f, 0xf2b25c, 0x12301f].map((c) => new Color(c))

  let last = -1
  return {
    group,
    dispose,
    update(_, t) {
      const step = Math.floor(t * 6)
      if (step === last) return
      last = step
      drawStatus(ctx, step)
      status.needsUpdate = true
      for (let i = 0; i < spots.length; i++) if (step < 0 || !leds.instanceColor || rand() < 0.3) leds.setColorAt(i, tones[Math.floor(rand() * tones.length)])
      leds.instanceColor!.needsUpdate = true
    },
  }
}
