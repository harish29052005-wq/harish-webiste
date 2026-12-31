// TradeLink: goods on a pallet, and the reverse auction for them running live on a tablet.
import { BoxGeometry, MeshStandardMaterial } from 'three'
import { clamp01, glass, matte, metal, print, seeded, sheet, slab, workshop, type Model } from './kit'
import { scan } from './scans'

const SANS = '"Geist Variable", system-ui, sans-serif'
const SUPPLIERS = ['Supplier A', 'Supplier B', 'Supplier C']
/** Who undercuts whom, and with what price. The auction restarts after the last bid. */
const BIDS: [number, number][] = [[0, 58200], [1, 57400], [2, 56900], [0, 56100], [2, 55300], [1, 54800], [0, 54100]]
const SECONDS_PER_BID = 1.5
const REST = 3
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`

function drawAuction(ctx: CanvasRenderingContext2D, bids: number) {
  const best = new Map<number, number>()
  for (const [who, price] of BIDS.slice(0, bids)) best.set(who, price)
  const ranking = [...best].sort((a, b) => a[1] - b[1])
  const isOver = bids === BIDS.length
  ctx.fillStyle = '#0a1122'
  ctx.fillRect(0, 0, 1024, 720)
  ctx.fillStyle = isOver ? '#5fdc93' : '#ff5a4d'
  ctx.beginPath()
  ctx.arc(66, 70, 15, 0, Math.PI * 2)
  ctx.fill()
  ctx.font = `600 46px ${SANS}`
  ctx.fillText(isOver ? 'Deal won' : 'Live auction', 98, 86)
  ctx.fillStyle = '#93a7cc'
  ctx.font = `500 38px ${SANS}`
  ctx.fillText('Lowest bid', 50, 176)
  ctx.fillStyle = '#fff'
  ctx.font = `700 138px ${SANS}`
  ctx.fillText(rupees(ranking[0][1]), 42, 306)
  ranking.forEach(([who, price], i) => {
    const y = 364 + i * 112
    ctx.fillStyle = i ? '#131f3a' : '#175a3a'
    ctx.beginPath()
    ctx.roundRect(42, y, 940, 96, 20)
    ctx.fill()
    ctx.fillStyle = '#eaf1ff'
    ctx.font = `600 44px ${SANS}`
    ctx.fillText(SUPPLIERS[who], 76, y + 63)
    ctx.textAlign = 'right'
    ctx.fillText(rupees(price), 948, y + 63)
    ctx.textAlign = 'left'
  })
}

export function marketplace(): Model {
  const { group, add, sub, track, dispose } = workshop()
  // Built in metres, then scaled to fit.
  const yard = sub([0.1, -0.47, -0.12])
  yard.rotation.set(0.12, -0.3, 0)
  group.scale.setScalar(1.12)

  const rand = seeded(3)
  const grain = track(print(512, 128, (ctx) => {
    ctx.fillStyle = '#b08a5c'
    ctx.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = `rgba(${rand() > 0.5 ? '74,48,24' : '214,180,132'},${0.05 + rand() * 0.16})`
      ctx.fillRect(rand() * 600 - 90, rand() * 128, 60 + rand() * 380, 1 + rand() * 2)
    }
  }))
  const wood = matte(0xffffff, { map: grain })
  for (let i = 0; i < 6; i++) add(new BoxGeometry(1.3, 0.022, 0.125), wood, [0, 0.133, (i - 2.5) * 0.165], yard)
  for (const z of [-0.41, 0, 0.41]) {
    add(new BoxGeometry(1.3, 0.02, 0.1), wood, [0, 0.01, z], yard)
    for (const x of [-0.58, 0, 0.58]) add(new BoxGeometry(0.14, 0.1, 0.1), wood, [x, 0.07, z], yard)
  }

  // `size` is half of each scan's diagonal, which keeps it at its real size.
  const crate = scan('crate', { size: 0.68, turn: [0, Math.PI / 2, 0] })
  const carton = scan('carton', { size: 0.365, turn: [0, Math.PI / 2, 0] })
  const sack = scan('sack', { size: 0.43, turn: [0, Math.PI / 2, 0] })
  crate.group.position.set(0, 0.375, -0.2)
  carton.group.position.set(-0.29, 0.775, -0.2)
  sack.group.position.set(0.26, 0.235, 0.27)
  yard.add(crate.group, carton.group, sack.group)
  const ready = Promise.all([crate.ready, carton.ready, sack.ready]).then(([, box, bag]) => {
    if (!box || !bag) return
    const secondBox = box.pose.clone()
    secondBox.position.x = 0.56
    secondBox.rotation.y += Math.PI + 0.12
    carton.group.add(secondBox)
    const secondBag = bag.pose.clone()
    secondBag.position.set(0.03, 0.165, -0.01)
    secondBag.rotation.y += Math.PI + 0.1
    sack.group.add(secondBag)
  })

  let ctx!: CanvasRenderingContext2D
  const screen = track(print(1024, 720, (c) => { ctx = c }))
  const tablet = sub([-0.24, 0.4, 0.66], yard)
  tablet.rotation.set(-0.2, 0.18, 0)
  add(slab(1.02, 0.74, 0.035, 0.05, 0.012), metal(0x9aa0ab, 0.3), [0, 0, 0], tablet)
  add(sheet(0.996, 0.716, 0.045), matte(0x020306, { roughness: 0.5 }), [0, 0, 0.0183], tablet)
  const lit = new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 1.1, roughness: 0.6 })
  add(sheet(0.945, 0.664, 0.022), lit, [0, 0, 0.0195], tablet)
  add(sheet(0.996, 0.716, 0.045), glass(), [0, 0, 0.022], tablet)

  let drawn = 0
  return {
    group,
    ready,
    dispose: () => { for (const goods of [crate, carton, sack]) goods.dispose(); dispose() },
    update(_, t) {
      const length = BIDS.length * SECONDS_PER_BID
      const bids = 1 + Math.floor(clamp01((t % (length + REST)) / length) * (BIDS.length - 1))
      if (bids === drawn) return
      drawAuction(ctx, drawn = bids)
      screen.needsUpdate = true
    },
  }
}
