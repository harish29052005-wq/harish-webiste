// The internship: a desk with the CRM on screen, lit by its lamp.
import { BoxGeometry, CylinderGeometry, InstancedMesh, LatheGeometry, Matrix4, MeshStandardMaterial, TorusGeometry, Vector2, type Mesh } from 'three'
import { clamp01, enamel, glass, matte, metal, print, sheet, slab, workshop, type Model } from './kit'
import { eachMesh, scan } from './scans'

const SANS = '"Geist Variable", system-ui, sans-serif'
const STAGES: [string, string, number][] = [['New', '#4d8dff', 3], ['In talks', '#f2b25c', 2], ['Won', '#5fdc93', 2]]
const COLUMN = 368
const TOP = 0.79 // height of the desk top, in metres

/** A CRM board. One client card travels from "New" to "Won". */
function drawBoard(ctx: CanvasRenderingContext2D, progress: number) {
  ctx.fillStyle = '#0d1630'
  ctx.fillRect(0, 0, 1200, 700)
  ctx.fillStyle = '#fff'
  ctx.font = `600 52px ${SANS}`
  ctx.fillText('Clients', 48, 84)
  const card = (x: number, y: number, color: string) => {
    ctx.fillStyle = '#23345f'
    ctx.beginPath()
    ctx.roundRect(x, y, 328, 112, 18)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x + 50, y + 56, 24, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#c9d8f7'
    ctx.fillRect(x + 92, y + 34, 176, 16)
    ctx.fillStyle = '#6f84b5'
    ctx.fillRect(x + 92, y + 66, 118, 13)
  }
  STAGES.forEach(([name, color, count], i) => {
    const x = 48 + i * COLUMN
    ctx.fillStyle = '#142145'
    ctx.beginPath()
    ctx.roundRect(x, 122, 352, 540, 22)
    ctx.fill()
    ctx.fillStyle = color
    ctx.font = `600 34px ${SANS}`
    ctx.fillText(name, x + 24, 176)
    for (let k = 0; k < count; k++) card(x + 12, 204 + k * 126, color)
  })
  const step = progress * 2
  const lane = Math.floor(step)
  const f = clamp01((step - lane) * 1.6)
  const at = Math.min(2, lane + f * f * (3 - 2 * f))
  card(60 + at * COLUMN, 204 + (at < 1 ? 3 - at : 2) * 126 - Math.sin((at % 1) * Math.PI) * 40, STAGES[Math.round(at)][1])
}

export function desk(): Model {
  const { group, add, sub, track, dispose } = workshop()
  group.scale.setScalar(0.9)
  const room = sub([0, -0.62, 0])
  room.rotation.set(0.2, -0.42, 0)

  // `size` is half of each scan's diagonal, which keeps it at its real size.
  const table = scan('desk', { size: 1.173 })
  table.group.position.set(0, 0.395, 0)
  let bulb: MeshStandardMaterial | null = null
  const lamp = scan('desk-lamp', {
    size: 0.552,
    turn: [0, 2.3, 0],
    onLoad: (root) => eachMesh(root, (mesh: Mesh) => {
      const material = mesh.material as MeshStandardMaterial
      if (!material.name.endsWith('light')) return
      material.emissive.set(0xffd9a0)
      bulb = material
    }),
  })
  lamp.group.position.set(0.72, TOP + 0.44, -0.16)
  room.add(table.group, lamp.group)

  let ctx!: CanvasRenderingContext2D
  const board = track(print(1200, 700, (c) => { ctx = c }))
  const steel = metal(0xaab2bf, 0.28)
  const black = matte(0x14171f, { roughness: 0.45 })
  const screen = sub([-0.12, TOP + 0.42, -0.18], room)
  add(slab(1.02, 0.61, 0.035, 0.02, 0.008), black, [0, 0, 0], screen)
  const lit = new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: board, emissiveIntensity: 1.15, roughness: 0.5 })
  add(sheet(0.985, 0.575, 0.008), lit, [0, 0, 0.0185], screen)
  add(sheet(0.985, 0.575, 0.008), glass(), [0, 0, 0.0205], screen)
  add(slab(0.07, 0.34, 0.025, 0.01, 0.004), steel, [0, -0.26, -0.035], screen)
  add(slab(0.32, 0.2, 0.014, 0.03, 0.004).rotateX(-Math.PI / 2), steel, [0, -0.412, 0], screen)

  // Keyboard, mouse and a mug of tea.
  const keyboard = sub([-0.14, TOP + 0.012, 0.2], room)
  add(slab(0.46, 0.155, 0.018, 0.014, 0.004).rotateX(-Math.PI / 2), steel, [0, 0, 0], keyboard)
  const keys = track(new InstancedMesh(track(new BoxGeometry(0.0265, 0.009, 0.0265)), track(matte(0x1b2030, { roughness: 0.6 })), 14 * 4))
  const at = new Matrix4()
  for (let i = 0; i < keys.count; i++) keys.setMatrixAt(i, at.makeTranslation(((i % 14) - 6.5) * 0.0315, 0.012, (Math.floor(i / 14) - 1.5) * 0.0325))
  keyboard.add(keys)
  add(slab(0.062, 0.105, 0.034, 0.03, 0.014).rotateX(-Math.PI / 2), black, [0.19, TOP + 0.018, 0.21], room)
  const mug = sub([0.42, TOP, 0.12], room)
  const china = enamel(0xf2b25c, { roughness: 0.3 })
  add(new LatheGeometry([[0, 0], [0.036, 0], [0.042, 0.008], [0.043, 0.1], [0.039, 0.1], [0.038, 0.012], [0, 0.01]].map(([x, y]) => new Vector2(x, y)), 48), china, [0, 0, 0], mug)
  add(new TorusGeometry(0.028, 0.007, 12, 32), china, [0.056, 0.052, 0], mug)
  add(new CylinderGeometry(0.038, 0.038, 0.002, 40), enamel(0x5a2c12, { roughness: 0.1 }), [0, 0.086, 0], mug)

  let drawn = -1
  return {
    group,
    ready: Promise.all([table.ready, lamp.ready]),
    dispose: () => { table.dispose(); lamp.dispose(); dispose() },
    update(_, t) {
      if (bulb) bulb.emissiveIntensity = 3
      const step = Math.floor(clamp01((t % 7) / 5) * 100)
      if (step === drawn) return
      drawBoard(ctx, (drawn = step) / 100)
      board.needsUpdate = true
    },
  }
}
