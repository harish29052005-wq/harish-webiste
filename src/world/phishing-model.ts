// Phishing: a scam text, the fake bank page behind its link, and the moment it is blocked.
import { ExtrudeGeometry, Shape, type CanvasTexture } from 'three'
import { clamp01, enamel, matte, metal, print, workshop, type Model } from './kit'
import { handset } from './project-models'

const SANS = '"Geist Variable", system-ui, sans-serif'
const W = 468, H = 1000
const SCENE = 3.6 // seconds each of the three screens stays up

type Ctx = CanvasRenderingContext2D
const box = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number, r = 18) => {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}
const write = (ctx: Ctx, text: string, x: number, y: number, size: number, color: string, weight = 500) => {
  ctx.fillStyle = color
  ctx.font = `${weight} ${size}px ${SANS}`
  ctx.fillText(text, x, y)
}
function sign(ctx: Ctx, x: number, y: number, size: number, fill: string, ink: string) {
  ctx.fillStyle = ctx.strokeStyle = fill
  ctx.lineJoin = 'round'
  ctx.lineWidth = size * 0.2
  ctx.beginPath()
  ctx.moveTo(x, y - size * 0.8)
  ctx.lineTo(x + size * 0.9, y + size * 0.7)
  ctx.lineTo(x - size * 0.9, y + size * 0.7)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  box(ctx, ink, x - size * 0.085, y - size * 0.36, size * 0.17, size * 0.62, size * 0.08)
  ctx.beginPath()
  ctx.arc(x, y + size * 0.47, size * 0.11, 0, Math.PI * 2)
  ctx.fill()
}

function drawMessage(ctx: Ctx, f: number) {
  box(ctx, '#f3f5fa', 0, 0, W, H, 0)
  box(ctx, '#ffffff', 0, 0, W, 176, 0)
  box(ctx, '#8c97ad', 36, 90, 62, 62, 31)
  write(ctx, '?', 56, 134, 38, '#fff', 700)
  write(ctx, 'Unknown number', 118, 132, 34, '#141b2b', 600)
  if (f < 0.12) return
  box(ctx, '#dfe4ee', 28, 226, 400, 420, 34)
  ;['Your bank account', 'has been LOCKED.', 'Verify now or lose', 'your money:'].forEach((line, i) => write(ctx, line, 58, 290 + i * 54, 40, '#141b2b', i === 1 ? 700 : 500))
  // The link is the trap: it looks nearly right.
  box(ctx, f > 0.72 ? '#ffd2cd' : '#c9d9ff', 50, 500, 356, 116, 20)
  write(ctx, 'my-bank-verify', 68, 550, 38, '#1450d8', 600)
  write(ctx, '.top/login', 68, 594, 38, '#1450d8', 600)
  if (f > 0.72) {
    ctx.fillStyle = 'rgba(20, 30, 60, 0.28)'
    ctx.beginPath()
    ctx.arc(250, 560, 34 + (f - 0.72) * 150, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawLogin(ctx: Ctx, f: number) {
  box(ctx, '#ffffff', 0, 0, W, H, 0)
  box(ctx, '#e6eaf2', 24, 84, W - 48, 66, 33)
  write(ctx, 'my-bank-verify.top', 52, 128, 33, '#c62f2f', 600)
  box(ctx, '#123a86', 0, 180, W, 150, 0)
  write(ctx, 'My Bank', 36, 275, 60, '#fff', 700)
  write(ctx, 'Confirm your details', 36, 402, 38, '#141b2b', 600)
  const field = (y: number, value: string) => {
    box(ctx, '#aab4c8', 34, y, W - 68, 92, 16)
    box(ctx, '#ffffff', 37, y + 3, W - 74, 86, 14)
    write(ctx, value, 58, y + 60, 38, '#141b2b')
  }
  field(446, 'harish'.slice(0, Math.floor(clamp01(f * 3.4) * 6)))
  field(562, '•'.repeat(Math.floor(clamp01((f - 0.34) * 2.4) * 9)))
  box(ctx, '#123a86', 34, 692, W - 68, 96, 18)
  ctx.textAlign = 'center'
  write(ctx, 'Sign in', W / 2, 753, 42, '#fff', 600)
  ctx.textAlign = 'left'
}

function drawBlocked(ctx: Ctx) {
  box(ctx, '#b3201c', 0, 0, W, H, 0)
  sign(ctx, W / 2, 320, 128, '#fff', '#b3201c')
  ctx.textAlign = 'center'
  write(ctx, 'Fake site', W / 2, 560, 68, '#fff', 700)
  write(ctx, 'blocked', W / 2, 634, 68, '#fff', 700)
  write(ctx, 'It was after your', W / 2, 716, 36, '#ffdcd8')
  write(ctx, 'password.', W / 2, 762, 36, '#ffdcd8')
  box(ctx, '#ffffff', 74, 826, W - 148, 88, 44)
  write(ctx, 'Go back', W / 2, 883, 40, '#b3201c', 600)
  ctx.textAlign = 'left'
}

/** A triangle with rounded corners, standing on its base. */
function triangle(size: number, radius: number) {
  const corners = [90, 210, 330].map((deg) => (deg * Math.PI) / 180)
  const shape = new Shape()
  corners.forEach((a) => shape.absarc(Math.cos(a) * size, Math.sin(a) * size, radius, a - Math.PI / 3, a + Math.PI / 3, false))
  return shape.closePath() as Shape
}
const solid = (shape: Shape, depth: number, bevel: number) =>
  new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 20 })

export function phishing(): Model {
  const bench = workshop()
  const { group, add, sub, track, dispose } = bench
  let ctx!: Ctx
  const screen: CanvasTexture = track(print(W, H, (c) => { ctx = c }))
  const phone = sub([-0.2, 0.06, -0.08])
  phone.rotation.set(-0.06, 0.2, 0.07)
  phone.scale.setScalar(1.14)
  handset(bench, phone, screen)

  // The road-sign kind of warning: enamel on steel, with a raised mark.
  const warning = sub([0.44, -0.5, 0.26])
  add(solid(triangle(0.33, 0.075), 0.03, 0.014), metal(0xc9d0dc, 0.25), [0, 0, -0.02], warning)
  add(solid(triangle(0.31, 0.06), 0.012, 0.006), enamel(0x14161c), [0, 0, 0.022], warning)
  add(solid(triangle(0.235, 0.05), 0.012, 0.006), enamel(0xffbe1a), [0, 0, 0.036], warning)
  const ink = matte(0x101218, { roughness: 0.4 })
  const stroke = new Shape()
  stroke.moveTo(-0.034, 0.17).lineTo(0.034, 0.17).lineTo(0.02, -0.045).lineTo(-0.02, -0.045).closePath()
  add(solid(stroke, 0.01, 0.006), ink, [0, 0.01, 0.052], warning)
  const dot = new Shape()
  dot.absarc(0, -0.095, 0.026, 0, Math.PI * 2)
  add(solid(dot, 0.01, 0.006), ink, [0, 0.005, 0.052], warning)

  let drawn = -1
  return {
    group,
    dispose,
    update(_, t) {
      const at = (t / SCENE) % 3
      warning.rotation.set(-0.04, Math.sin(t * 0.8) * 0.22 - 0.1, -0.06)
      // The sign jumps forward when the page is caught.
      warning.scale.setScalar(1 + Math.max(0, Math.sin(clamp01((at - 2) * 5) * Math.PI)) * 0.12)
      const frame = Math.floor(at * 24)
      if (frame === drawn || (at >= 2 && drawn >= 48)) return
      drawn = frame
      if (at < 1) drawMessage(ctx, at)
      else if (at < 2) drawLogin(ctx, at - 1)
      else drawBlocked(ctx)
      write(ctx, '9:41', 38, 50, 25, at < 2 ? '#141b2b' : '#fff', 600)
      screen.needsUpdate = true
    },
  }
}
