// SSLC textbooks: three in a pile, two more standing on top with their covers to the viewer.
import { BoxGeometry, Matrix4, Vector3, type Object3D } from 'three'
import { enamel, matte, print, sheet, slab, workshop, type Model } from './kit'

type Paint = (ctx: CanvasRenderingContext2D) => void
interface Book { title: string; color: string; ink: string; picture?: Paint }

const SANS = '"Plus Jakarta Sans Variable", "Nirmala UI", "Noto Sans Kannada", system-ui, sans-serif'
const WIDTH = 0.8, HEIGHT = 1.08, THICK = 0.17, BOARD = 0.016

/** Parabola, axes and a set square. */
const maths: Paint = (ctx) => {
  ctx.lineWidth = 3
  ctx.globalAlpha = 0.3
  for (let i = 0; i <= 8; i++) {
    ctx.strokeRect(96 + i * 72, 440, 0.01, 432)
    if (i <= 6) ctx.strokeRect(96, 440 + i * 72, 576, 0.01)
  }
  ctx.globalAlpha = 1
  ctx.lineWidth = 7
  ctx.strokeRect(384, 430, 0.01, 452)
  ctx.strokeRect(86, 800, 596, 0.01)
  ctx.lineWidth = 12
  ctx.beginPath()
  for (let x = -230; x <= 230; x += 10) ctx.lineTo(384 + x, 790 - (x * x) / 160)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)'
  ctx.beginPath()
  ctx.moveTo(440, 800)
  ctx.lineTo(672, 800)
  ctx.lineTo(672, 580)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}
/** An atom above a flask. */
const science: Paint = (ctx) => {
  ctx.lineWidth = 11
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.ellipse(384, 650, 250, 92, (i * Math.PI) / 3, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(384 + Math.cos((i * Math.PI) / 3) * 250, 650 + Math.sin((i * Math.PI) / 3) * 250, 21, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.arc(384, 650, 44, 0, Math.PI * 2)
  ctx.fill()
}

const STANDING: Book[] = [
  { title: 'Science', color: '#0d7a5f', ink: '#fff3c9', picture: science },
  { title: 'Mathematics', color: '#1d4fbf', ink: '#ffffff', picture: maths },
]
const PILE: Book[] = [
  { title: 'Social Science', color: '#a8481c', ink: '#fff0d6' },
  { title: 'ಕನ್ನಡ', color: '#c79a14', ink: '#2a1603' },
  { title: 'English', color: '#8c1f3b', ink: '#ffe9ee' },
]

const cover = ({ title, color, ink, picture }: Book) => print(768, 1037, (ctx) => {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 768, 1037)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'
  ctx.fillRect(0, 0, 40, 1037) // the crease beside the spine
  ctx.fillRect(0, 930, 768, 107)
  ctx.fillStyle = ctx.strokeStyle = ink
  ctx.font = `800 150px ${SANS}`
  ctx.fillText('SSLC', 82, 190)
  ctx.font = `600 84px ${SANS}`
  ctx.fillText(title, 86, 318, 620)
  ctx.font = `500 46px ${SANS}`
  ctx.fillText('Class 10 textbook', 86, 1000)
  picture?.(ctx)
})
const spine = ({ title, color, ink }: Book) => print(1024, 160, (ctx) => {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1024, 160)
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.75
  ctx.fillRect(46, 0, 8, 160)
  ctx.fillRect(970, 0, 8, 160)
  ctx.globalAlpha = 1
  ctx.textBaseline = 'middle'
  ctx.font = `700 88px ${SANS}`
  ctx.fillText(title, 90, 84, 600)
  ctx.textAlign = 'right'
  ctx.font = `800 70px ${SANS}`
  ctx.fillText('SSLC', 936, 84)
})

export function textbooks(): Model {
  const { group, add, sub, track, dispose } = workshop()
  // The cut edges of a block of pages.
  const edges = track(print(16, 256, (ctx) => {
    for (let y = 0; y < 256; y++) {
      const v = 205 + ((y * 37) % 45)
      ctx.fillStyle = `rgb(${v}, ${v - 7}, ${v - 26})`
      ctx.fillRect(0, y, 16, 1)
    }
  }))
  const paper = matte(0xffffff, { map: edges })
  const block = new BoxGeometry(WIDTH - 0.05, THICK - BOARD * 2, HEIGHT - 0.05).rotateX(Math.PI / 2)
  const board = slab(WIDTH, HEIGHT, BOARD, 0.012, 0.005)
  const back = slab(BOARD, HEIGHT, THICK, 0.004, 0.003)
  const face = sheet(WIDTH - 0.012, HEIGHT - 0.012, 0.01)
  const side = sheet(HEIGHT - 0.012, THICK - 0.008, 0.004)
    .applyMatrix4(new Matrix4().makeBasis(new Vector3(0, -1, 0), new Vector3(0, 0, 1), new Vector3(-1, 0, 0)))
  const lacquer = { roughness: 0.62, specularIntensity: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 0.55 }

  /** A closed book: cover toward +z, spine on the left. */
  const book = (b: Book, parent: Object3D) => {
    const cloth = enamel(b.color, lacquer)
    add(block, paper, [-0.005, 0, 0], parent)
    for (const s of [-1, 1]) add(board, cloth, [0, 0, (s * (THICK - BOARD)) / 2], parent)
    add(back, cloth, [-WIDTH / 2, 0, 0], parent)
    add(face, enamel(0xffffff, { ...lacquer, map: track(cover(b)) }), [0, 0, THICK / 2 + 0.002], parent)
    add(side, enamel(0xffffff, { ...lacquer, map: track(spine(b)) }), [-WIDTH / 2 - BOARD / 2 - 0.002, 0, 0], parent)
  }

  // Lying down: the cover looks up and the spine faces the viewer.
  const flat = new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(-1, 0, 0), new Vector3(0, 1, 0))
  const pile = sub([0, -0.86, 0])
  pile.scale.setScalar(1.15)
  PILE.forEach((b, i) => {
    const place = sub([[-0.03, 0.04, 0][i], (i + 0.5) * (THICK + 0.004), 0], pile)
    place.rotation.y = [0.05, -0.08, 0.04][i]
    const lying = sub([0, 0, 0], place)
    lying.quaternion.setFromRotationMatrix(flat)
    book(b, lying)
  })
  const top = -0.86 + PILE.length * (THICK + 0.004) * 1.15
  STANDING.forEach((b, i) => {
    const place = sub([i ? 0.29 : -0.33, top + 0.505, i ? 0.12 : -0.13])
    place.rotation.set(-0.05, i ? 0.12 : 0.3, 0)
    place.scale.setScalar(0.93)
    book(b, place)
  })

  return {
    group,
    dispose,
    update(_, t) {
      group.rotation.set(0.1, 0.16 + Math.sin(t * 0.4) * 0.22, 0)
    },
  }
}
