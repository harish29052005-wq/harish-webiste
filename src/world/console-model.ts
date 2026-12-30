// A security operations desk: a curved screen tracking attacks on a live world map, with keyboard and mouse.
import { BoxGeometry, CylinderGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, SphereGeometry, type BufferGeometry, type CanvasTexture } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { clamp01, glass, glow, matte, metal, MONO, print, slab, workshop, type Model } from './kit'

const W = 1280, H = 560
const MAP = { x: 24, y: 78, width: 868, height: 434 }
const HOME: [number, number] = [15.85, 74.5]
/** Where the attacks on screen come from: latitude, longitude, address, kind. */
const ATTACKS: [number, number, string, string][] = [
  [52.4, 4.9, '185.220.101.4', 'SSH brute force'], [40.7, -74, '104.244.72.9', 'SQL injection'], [-23.5, -46.6, '177.54.144.2', 'Port scan'],
  [35.7, 139.7, '133.18.23.77', 'Phishing link'], [55.7, 37.6, '95.173.136.70', 'Malware upload'], [-33.9, 151.2, '103.4.16.12', 'DDoS flood'],
  [37.8, -122.4, '198.51.100.23', 'XSS attempt'], [-1.3, 36.8, '197.248.5.16', 'Credential stuffing'],
]
const onMap = ([lat, lon]: [number, number]): [number, number] =>
  [MAP.x + ((lon + 180) / 360) * MAP.width, MAP.y + ((90 - lat) / 180) * MAP.height]
const SECONDS_EACH = 1.5

/** The parts of the screen that never change. */
function drawBackground(ctx: CanvasRenderingContext2D, lights?: HTMLImageElement) {
  ctx.fillStyle = '#040a18'
  ctx.fillRect(0, 0, W, H)
  if (lights) {
    // City lights turned blue, twice over, so the continents read.
    ctx.save()
    ctx.filter = 'grayscale(1) brightness(2.6) contrast(1.1) sepia(1) hue-rotate(175deg) saturate(4)'
    ctx.drawImage(lights, MAP.x, MAP.y, MAP.width, MAP.height)
    ctx.restore()
  }
  ctx.strokeStyle = 'rgba(77, 141, 255, 0.16)'
  ctx.lineWidth = 1
  for (let i = 0; i <= 12; i++) ctx.strokeRect(MAP.x + (i / 12) * MAP.width, MAP.y, 0.01, MAP.height)
  for (let i = 0; i <= 6; i++) ctx.strokeRect(MAP.x, MAP.y + (i / 6) * MAP.height, MAP.width, 0.01)
  ctx.fillStyle = '#eaf1ff'
  ctx.font = `600 30px ${MONO}`
  ctx.fillText('Security operations', 26, 50)
  ctx.fillStyle = '#0a1630'
  ctx.fillRect(912, 78, 344, 434)
}

function drawAttacks(ctx: CanvasRenderingContext2D, t: number) {
  const now = t / SECONDS_EACH, current = Math.floor(now)
  const [homeX, homeY] = onMap(HOME)
  ctx.lineCap = 'round'
  for (let age = 0; age < 4; age++) {
    const n = current - age
    if (n < 0) continue
    const [lat, lon] = ATTACKS[n % ATTACKS.length]
    const [x, y] = onMap([lat, lon])
    const flown = clamp01((now - n) / 1.4)
    const lift = Math.min(y, homeY) - 40 - Math.abs(x - homeX) * 0.2
    const at = (k: number): [number, number] => [(1 - k) ** 2 * x + 2 * k * (1 - k) * ((x + homeX) / 2) + k * k * homeX, (1 - k) ** 2 * y + 2 * k * (1 - k) * lift + k * k * homeY]
    ctx.globalAlpha = 1 - age * 0.25
    ctx.strokeStyle = ctx.fillStyle = flown < 1 ? '#ff5a52' : '#5ef08f'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let k = 0.04; k <= flown + 0.001; k += 0.04) ctx.lineTo(...at(k))
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, 7, 0, Math.PI * 2)
    ctx.fill()
  }
  // The shield round home, struck each time one is stopped.
  const hit = (now + 0.6) % 1
  ctx.globalAlpha = 1 - hit
  ctx.strokeStyle = '#5ef08f'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(homeX, homeY, 12 + hit * 34, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.fillStyle = '#5ef08f'
  ctx.beginPath()
  ctx.arc(homeX, homeY, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.font = `600 26px ${MONO}`
  ctx.fillText(`${1284 + current} blocked`, 1062, 50)
  for (let row = 0; row < 6; row++) {
    const n = current - row
    if (n < 0) continue
    const [, , address, kind] = ATTACKS[n % ATTACKS.length]
    const top = 92 + row * 70
    const isStopped = now - n > 1.4 || row > 0
    ctx.fillStyle = isStopped ? '#5ef08f' : '#ff5a52'
    ctx.fillRect(926, top, 6, 52)
    ctx.fillStyle = '#eaf1ff'
    ctx.font = `500 23px ${MONO}`
    ctx.fillText(kind, 946, top + 21)
    ctx.fillStyle = '#93a7cc'
    ctx.font = `400 19px ${MONO}`
    ctx.fillText(address, 946, top + 47)
  }
}

/** Wraps a flat part round the viewer, as curved monitors are. */
function curve<T extends BufferGeometry>(geometry: T, radius: number) {
  const { position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const angle = position.getX(i) / radius, r = radius - position.getZ(i)
    position.setX(i, Math.sin(angle) * r)
    position.setZ(i, radius - Math.cos(angle) * r)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function soc(): Model {
  const { group, add, sub, track, dispose } = workshop()
  let ctx!: CanvasRenderingContext2D
  const picture: CanvasTexture = track(print(W, H, (c) => { ctx = c }))
  const background = document.createElement('canvas')
  background.width = W
  background.height = H
  drawBackground(background.getContext('2d')!)
  const lights = new Image()
  lights.src = '/models/earth-night.webp'
  const ready = lights.decode().then(() => drawBackground(background.getContext('2d')!, lights), (e: unknown) => console.warn('Attack map without its map:', e))

  const shell = matte(0x1b2130, { roughness: 0.5 })
  const steel = metal(0x9aa3b3, 0.3)
  group.scale.setScalar(1.12)
  const monitor = sub([0, 0.27, -0.12])
  monitor.rotation.x = -0.04
  const BEND = 1.9
  add(curve(new BoxGeometry(1.76, 0.8, 0.045, 64, 1, 1), BEND), shell, [0, 0, 0], monitor)
  const lit = new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: picture, emissiveIntensity: 1.15, roughness: 0.5 })
  add(curve(new PlaneGeometry(1.715, 0.75, 64, 1), BEND), lit, [0, 0.008, 0.032], monitor)
  const gloss = glass()
  gloss.opacity = 0.12
  add(curve(new PlaneGeometry(1.715, 0.75, 64, 1), BEND), gloss, [0, 0.008, 0.038], monitor)
  add(new CylinderGeometry(0.055, 0.075, 0.62, 40), steel, [0, -0.36, -0.1], monitor)
  add(slab(0.56, 0.34, 0.03, 0.06).rotateX(-Math.PI / 2), steel, [0, -0.44, -0.16])

  // Keyboard: a slab of keys lit from underneath.
  const keyboard = sub([-0.1, -0.43, 0.38])
  keyboard.rotation.x = 0.1
  add(new RoundedBoxGeometry(1.02, 0.045, 0.34, 4, 0.016), shell, [0, 0, 0], keyboard)
  add(new BoxGeometry(0.98, 0.004, 0.3), glow(0x2f74ff, 1.4), [0, 0.0235, 0], keyboard)
  const COLUMNS = 16, ROWS = 5
  const keys = new InstancedMesh(track(new RoundedBoxGeometry(0.052, 0.026, 0.05, 2, 0.008)), track(matte(0x10141f, { roughness: 0.55 })), COLUMNS * ROWS)
  keys.castShadow = keys.receiveShadow = true
  keyboard.add(keys)
  const pressed = new Matrix4()
  const place = (i: number, depth: number) =>
    keys.setMatrixAt(i, pressed.makeTranslation(((i % COLUMNS) - (COLUMNS - 1) / 2) * 0.0605, 0.036 - depth, (Math.floor(i / COLUMNS) - (ROWS - 1) / 2) * 0.058))
  for (let i = 0; i < COLUMNS * ROWS; i++) place(i, 0)
  const mouse = add(new SphereGeometry(0.085, 40, 24), shell, [0.58, -0.44, 0.4])
  mouse.scale.set(0.72, 0.5, 1.15)
  add(new CylinderGeometry(0.014, 0.014, 0.012, 20).rotateZ(Math.PI / 2), glow(0x5ef08f, 1.6), [0.58, -0.4, 0.35])

  let drawnAt = -1
  let last = 0
  return {
    group,
    ready,
    dispose: () => { keys.dispose(); dispose() },
    update(_, t) {
      if (Math.abs(t - drawnAt) > 0.09 || drawnAt < 0) {
        drawnAt = t
        ctx.drawImage(background, 0, 0)
        drawAttacks(ctx, t)
        picture.needsUpdate = true
      }
      // Someone is typing.
      const key = (Math.floor(t * 7) * 37) % (COLUMNS * ROWS)
      if (key !== last) place(last, 0)
      place(last = key, Math.sin(((t * 7) % 1) * Math.PI) * 0.014)
      keys.instanceMatrix.needsUpdate = true
    },
  }
}
