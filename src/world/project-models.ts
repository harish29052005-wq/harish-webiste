// Models of what a project does, for the projects that no real-world object stands for.
import { CanvasTexture, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import { clamp01, COLORS, glass, glow, matte, metal, MONO, print, sheet, slab, workshop, type Model } from './kit'

const SANS = '"Geist Variable", system-ui, sans-serif'

// ------------------------------------------------------------------ File Sharing Hub: one phone sends, the other receives
const FILES: [string, string, string][] = [['report.pdf', '4.2 MB', '#e2574c'], ['holiday.jpg', '8.1 MB', '#3f9b5f'], ['demo.mp4', '96 MB', '#7a5be0'], ['notes.docx', '1.3 MB', '#2f6fd8']]
const PHONE = { width: 0.74, height: 1.56, depth: 0.075 }

function drawTransfer(ctx: CanvasRenderingContext2D, isSender: boolean, progress: number) {
  const W = 468, H = 1000
  ctx.fillStyle = '#0a1122'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#eaf1ff'
  ctx.font = `600 24px ${SANS}`
  ctx.fillText('9:41', 40, 50)
  ctx.font = `600 44px ${SANS}`
  ctx.fillText(isSender ? 'Sending' : 'Receiving', 36, 150)
  ctx.fillStyle = '#93a7cc'
  ctx.font = `400 25px ${SANS}`
  ctx.fillText('4 files over Wi-Fi', 36, 192)
  ctx.beginPath()
  ctx.lineWidth = 20
  ctx.strokeStyle = '#1a2745'
  ctx.arc(W / 2, 372, 116, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.lineCap = 'round'
  ctx.strokeStyle = isSender ? '#4d8dff' : '#5fdc93'
  ctx.arc(W / 2, 372, 116, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2 + 0.001)
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.font = `600 62px ${SANS}`
  ctx.fillText(`${Math.round(progress * 100)}%`, W / 2, 394)
  ctx.textAlign = 'left'
  FILES.forEach(([name, size, color], i) => {
    const y = 556 + i * 102
    ctx.fillStyle = '#131f3a'
    ctx.beginPath()
    ctx.roundRect(28, y, W - 56, 88, 18)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(44, y + 18, 44, 52, 9)
    ctx.fill()
    ctx.fillStyle = '#eaf1ff'
    ctx.font = `500 26px ${SANS}`
    ctx.fillText(name, 108, y + 40)
    ctx.fillStyle = '#93a7cc'
    ctx.font = `400 21px ${SANS}`
    ctx.fillText(size, 108, y + 69)
    const done = clamp01(progress * FILES.length - i)
    ctx.fillStyle = done === 1 ? '#5fdc93' : '#93a7cc'
    ctx.font = `500 23px ${MONO}`
    ctx.fillText(done === 1 ? 'Done' : `${Math.round(done * 100)}%`, W - 112, y + 53)
  })
}

/** A phone lying in `phone`, its screen showing `picture`. */
export function handset({ add }: ReturnType<typeof workshop>, phone: Group, picture: CanvasTexture) {
  const { width, height, depth } = PHONE
  const titanium = metal(0x8f949e, 0.3)
  const back = matte(0x232a38, { roughness: 0.42 })
  add(slab(width, height, depth, 0.1, 0.018), titanium, [0, 0, 0], phone)
  add(sheet(width - 0.03, height - 0.03, 0.1), back, [0, 0, -depth / 2 - 0.0006], phone).rotation.y = Math.PI
  add(sheet(width - 0.028, height - 0.028, 0.1), matte(0x020306, { roughness: 0.5 }), [0, 0, depth / 2 + 0.0008], phone)
  const lit = new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: picture, emissiveIntensity: 1.1, roughness: 0.6 })
  add(sheet(width - 0.062, height - 0.062, 0.085), lit, [0, 0, depth / 2 + 0.0018], phone)
  add(new CircleGeometry(0.017, 28), matte(0x000000, { roughness: 0.1 }), [0, height / 2 - 0.07, depth / 2 + 0.003], phone)
  add(sheet(width - 0.028, height - 0.028, 0.1), glass(), [0, 0, depth / 2 + 0.005], phone)
  for (const [y, length] of [[0.32, 0.12], [0.14, 0.2]]) add(slab(0.016, length, 0.026, 0.004, 0.003), titanium, [width / 2 + 0.006, y, 0], phone)
}

export function phones(): Model {
  const bench = workshop()
  const { group, sub, track, dispose } = bench
  const screens = [true, false].map((isSender) => {
    let ctx!: CanvasRenderingContext2D
    const texture: CanvasTexture = track(print(468, 1000, (c) => { ctx = c }))
    return { isSender, texture, ctx }
  })
  screens.forEach(({ isSender, texture }, i) => {
    const side = isSender ? -1 : 1
    const phone = sub([side * 0.47, side * -0.08, i * -0.1])
    phone.rotation.set(-0.05, side * -0.42, side * -0.09)
    handset(bench, phone, texture)
  })
  let drawn = -1
  return {
    group,
    dispose,
    update(_, t) {
      // Six seconds to send everything, then a short rest at 100%.
      const step = Math.floor(clamp01((t % 7.5) / 6) * 60)
      if (step === drawn) return
      drawn = step
      for (const screen of screens) {
        drawTransfer(screen.ctx, screen.isSender, clamp01(step / 60 - (screen.isSender ? 0 : 0.02) * (step < 60 ? 1 : 0)))
        screen.texture.needsUpdate = true
      }
    },
  }
}

// ------------------------------------------------------------------ Velocity: a speedometer that climbs as downloads run in parallel
export function gauge(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const START = Math.PI * 1.22, SWEEP = Math.PI * 1.44
  const chrome = metal(0xe8ecf3, 0.12)
  const section = ([[0.8, 0.02], [0.82, 0.1], [0.87, 0.14], [0.93, 0.13], [0.97, 0.07], [0.98, -0.02], [0.94, -0.16], [0.86, -0.2]] as const).map(([x, y]) => new Vector2(x, y))
  add(new LatheGeometry(section, 128).rotateX(Math.PI / 2), chrome)
  add(new CylinderGeometry(0.88, 0.8, 0.12, 96).rotateX(Math.PI / 2), matte(COLORS.dark), [0, 0, -0.2])
  const dial = (paint: (ctx: CanvasRenderingContext2D) => void) => track(print(1024, 1024, (ctx) => { ctx.translate(512, 512); paint(ctx) }))
  const marks = (ctx: CanvasRenderingContext2D, isLight: boolean) => {
    for (let i = 0; i <= 50; i++) {
      const a = -(START - (i / 50) * SWEEP)
      const isMajor = i % 5 === 0
      ctx.strokeStyle = i > 40 ? '#ff4b3e' : isLight ? '#cfe0ff' : '#eef2f8'
      ctx.lineWidth = isMajor ? 9 : 4
      ctx.beginPath()
      ctx.moveTo(Math.cos(a) * (isMajor ? 408 : 436), Math.sin(a) * (isMajor ? 408 : 436))
      ctx.lineTo(Math.cos(a) * 470, Math.sin(a) * 470)
      ctx.stroke()
      if (!isMajor) continue
      ctx.fillStyle = ctx.strokeStyle
      ctx.font = `600 58px ${SANS}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(i * 2), Math.cos(a) * 338, Math.sin(a) * 338)
    }
    ctx.fillStyle = '#93a7cc'
    ctx.font = `500 42px ${SANS}`
    ctx.fillText('MB/s', 0, 190)
  }
  const face = matte(0xffffff, {
    roughness: 0.7,
    map: dial((ctx) => {
      const shade = ctx.createRadialGradient(0, 0, 60, 0, 0, 512)
      shade.addColorStop(0, '#1c222e')
      shade.addColorStop(1, '#090b11')
      ctx.fillStyle = shade
      ctx.fillRect(-512, -512, 1024, 1024)
      marks(ctx, false)
    }),
    emissive: new Color(0xffffff), emissiveIntensity: 0.55,
    emissiveMap: dial((ctx) => { ctx.fillStyle = '#000'; ctx.fillRect(-512, -512, 1024, 1024); marks(ctx, true) }),
  })
  add(new CircleGeometry(0.82, 128), face, [0, 0, -0.02])
  const needle = sub([0, 0, 0.04])
  const blade = new Shape([[-0.16, 0.026], [0.62, 0.007], [0.64, 0], [0.62, -0.007], [-0.16, -0.026]].map(([x, y]) => new Vector2(x, y)))
  add(new ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }), glow(0xff3d2e, 0.9), [0, 0, 0], needle)
  add(new CylinderGeometry(0.085, 0.1, 0.07, 56).rotateX(Math.PI / 2), matte(0x0c0e13), [0, 0, 0.03])
  add(new TorusGeometry(0.086, 0.008, 12, 56), chrome, [0, 0, 0.066])
  // A shallow glass dome over the dial.
  const dome = add(new SphereGeometry(0.84, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), glass(), [0, 0, 0.05])
  dome.scale.z = 0.16
  return {
    group,
    dispose,
    update(_, t) {
      const f = clamp01(0.7 + Math.sin(t * 0.9) * 0.2 + Math.sin(t * 13) * 0.006)
      needle.rotation.z = START - f * SWEEP
    },
  }
}
