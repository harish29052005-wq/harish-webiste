// Sentiment Pro: the feedback terminal shops put by the door, its smiley buttons pressed by one customer after another.
import { CylinderGeometry, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three'
import { clamp01, enamel, glass, matte, metal, print, sheet, slab, workshop, type Model } from './kit'

const SANS = '"Geist Variable", system-ui, sans-serif'
/** Colour of each button, and how far its mouth curves: 1 is a full smile, -1 the reverse. */
const MOODS: [string, number][] = [['#16a05a', 1], ['#8cc63f', 0.55], ['#f5a623', 0], ['#e2483d', -0.7]]
/** The buttons customers press, in turn. */
const PRESSES = [0, 1, 0, 0, 2, 1, 0, 3]
const SECONDS_PER_PRESS = 1.25

function drawFace(ctx: CanvasRenderingContext2D, [color, smile]: [string, number]) {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  for (const x of [94, 162]) { ctx.beginPath(); ctx.ellipse(x, 104, 13, 18, 0, 0, Math.PI * 2); ctx.fill() }
  ctx.lineWidth = 15
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(76, 162 - smile * 12)
  ctx.quadraticCurveTo(128, 162 + smile * 62, 180, 162 - smile * 12)
  ctx.stroke()
}

function drawResults(ctx: CanvasRenderingContext2D, counts: number[]) {
  const total = counts.reduce((a, b) => a + b)
  ctx.fillStyle = '#0a1122'
  ctx.fillRect(0, 0, 1200, 560)
  ctx.fillStyle = '#fff'
  ctx.font = `600 82px ${SANS}`
  ctx.fillText('How was your order?', 60, 126)
  ctx.font = `700 150px ${SANS}`
  ctx.fillStyle = '#5fdc93'
  const happy = `${Math.round(((counts[0] + counts[1]) / total) * 100)}%`
  ctx.fillText(happy, 54, 322)
  const after = 54 + ctx.measureText(happy).width + 34
  ctx.fillStyle = '#eaf1ff'
  ctx.font = `600 56px ${SANS}`
  ctx.fillText('positive', after, 262)
  ctx.fillStyle = '#93a7cc'
  ctx.font = `500 46px ${SANS}`
  ctx.fillText(`${total.toLocaleString('en-IN')} reviews`, after, 322)
  // One bar, shared out between the four answers.
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(60, 400, 1080, 84, 42)
  ctx.clip()
  let x = 60
  counts.forEach((count, i) => {
    const width = (count / total) * 1080
    ctx.fillStyle = MOODS[i][0]
    ctx.fillRect(x, 400, width + 1, 84)
    x += width
  })
  ctx.restore()
}

export function feedback(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const shell = enamel(0xe9edf4, { roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.7 })
  const steel = metal(0xaeb6c3, 0.28)
  const stand = sub([0, 0.02, 0])
  stand.rotation.set(0.1, 0.32, 0)

  // The desk with the buttons slopes toward the customer; the screen stands up behind it.
  const desk = sub([0, -0.4, 0.2], stand)
  desk.rotation.x = -0.8
  add(slab(1.66, 0.62, 0.13, 0.13, 0.03), shell, [0, 0, 0], desk)
  add(slab(1.56, 0.52, 0.02, 0.1, 0.006), matte(0x1b2230, { roughness: 0.5 }), [0, 0, 0.063], desk)
  const back = sub([0, 0.27, -0.14], stand)
  back.rotation.x = -0.14
  add(slab(1.66, 0.86, 0.09, 0.1, 0.025), shell, [0, 0, 0], back)
  add(sheet(1.56, 0.76, 0.07), matte(0x020306, { roughness: 0.5 }), [0, 0, 0.0465], back)
  for (const x of [-0.5, 0.5]) add(new CylinderGeometry(0.035, 0.035, 0.3, 32), steel, [x, -0.26, -0.14], stand)
  add(slab(1.3, 0.66, 0.04, 0.12, 0.012).rotateX(-Math.PI / 2), steel, [0, -0.66, 0.08], stand)

  let ctx!: CanvasRenderingContext2D
  const screen = track(print(1200, 560, (c) => { ctx = c }))
  const lit = new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 1.1, roughness: 0.6 })
  add(sheet(1.5, 0.7, 0.045), lit, [0, 0, 0.048], back)
  add(sheet(1.56, 0.76, 0.07), glass(), [0, 0, 0.051], back)

  const buttons = MOODS.map((mood, i) => {
    const x = (i - 1.5) * 0.375
    add(new TorusGeometry(0.166, 0.014, 16, 64), steel, [x, 0, 0.075], desk)
    const button = sub([x, 0, 0.07], desk)
    const face = track(print(256, 256, (c) => drawFace(c, mood)))
    const paint = enamel(0xffffff, { map: face, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.25, roughness: 0.35, envMapIntensity: 0.55 })
    // A shallow dome, with the face printed straight down onto it.
    const dome = new SphereGeometry(0.155, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)
    const { position, uv } = dome.attributes
    for (let v = 0; v < uv.count; v++) uv.setXY(v, position.getX(v) / 0.31 + 0.5, position.getY(v) / 0.31 + 0.5)
    add(dome.scale(1, 1, 0.42), paint, [0, 0, 0], button)
    return { button, paint }
  })

  const counts = [812, 341, 198, 129]
  let last = -1
  return {
    group,
    dispose,
    update(_, t) {
      const beat = Math.floor(t / SECONDS_PER_PRESS)
      const pressed = PRESSES[beat % PRESSES.length]
      const down = Math.sin(clamp01(((t / SECONDS_PER_PRESS) % 1) * 2.4) * Math.PI)
      buttons.forEach(({ button, paint }, i) => {
        const push = i === pressed ? down : 0
        button.position.z = 0.07 - push * 0.035
        paint.emissiveIntensity = 0.25 + push * 0.6
      })
      if (beat === last) return
      last = beat
      counts[pressed]++
      drawResults(ctx, counts)
      screen.needsUpdate = true
    },
  }
}
