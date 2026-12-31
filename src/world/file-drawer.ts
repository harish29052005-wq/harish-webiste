// Digital Shelf: a steel filing drawer whose files leave for the cloud.
import { Color, Group, MeshBasicMaterial, PlaneGeometry, Shape, ExtrudeGeometry, SRGBColorSpace, TextureLoader, CylinderGeometry, type Mesh } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { clamp01, enamel, fuse, matte, metal, print, sheet, slab, workshop, type Model } from './kit'

const SANS = '"Geist Variable", system-ui, sans-serif'
const FOLDERS = ['Photos', 'Notes', 'Code', 'Videos', 'Music', 'Exams', 'Work', 'Backup', 'Travel']
const MANILA = [0xe3bf7d, 0xdcb56f, 0xe8c88c]
/** Width, height and depth of the cabinet; how far the top drawer stands out of it. */
const CABINET = [0.92, 0.84, 0.6] as const
const PULL = 0.56
const LAP = 7.5 // seconds for a file to go from the drawer to the cloud and the next to follow

type Kind = 'pdf' | 'photo' | 'code'
/** The face of a file: a document, a photograph or source code. */
const page = (kind: Kind) => print(256, 340, (ctx) => {
  ctx.fillStyle = kind === 'code' ? '#111a30' : '#fbfaf6'
  ctx.fillRect(0, 0, 256, 340)
  if (kind === 'photo') {
    const sky = ctx.createLinearGradient(0, 16, 0, 240)
    sky.addColorStop(0, '#2d6fb8')
    sky.addColorStop(1, '#f6c58c')
    ctx.fillStyle = sky
    ctx.fillRect(16, 16, 224, 250)
    ctx.fillStyle = '#fff1cf'
    ctx.beginPath()
    ctx.arc(170, 150, 24, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1f3d3a'
    ctx.beginPath()
    ctx.moveTo(16, 210)
    ctx.bezierCurveTo(80, 150, 130, 230, 240, 180)
    ctx.lineTo(240, 266)
    ctx.lineTo(16, 266)
    ctx.fill()
    return
  }
  if (kind === 'code') {
    const inks = ['#7aa8ff', '#f2b25c', '#7ee0a1', '#c9d8f7']
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = inks[(i * 3) % 4]
      ctx.fillRect(22 + [0, 18, 36, 18][i % 4], 28 + i * 23, 50 + ((i * 47) % 110), 9)
    }
    return
  }
  ctx.fillStyle = '#d8433f'
  ctx.beginPath()
  ctx.roundRect(22, 24, 84, 42, 8)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = `700 27px ${SANS}`
  ctx.fillText('PDF', 36, 55)
  ctx.fillStyle = '#a4a9b5'
  for (let i = 0; i < 10; i++) ctx.fillRect(22, 92 + i * 22, i % 4 === 3 ? 130 : 210, 8)
})

/** Every label on one sheet, a row each: the two drawers, then the folders. */
const LABELS = ['Digital Shelf', 'Archive', ...FOLDERS]
const labelSheet = () => print(256, 96 * LABELS.length, (ctx) => {
  ctx.fillStyle = '#fdfaf2'
  ctx.fillRect(0, 0, 256, 96 * LABELS.length)
  ctx.fillStyle = '#1d2433'
  ctx.textAlign = 'center'
  LABELS.forEach((text, i) => {
    ctx.font = `600 ${text.length > 9 ? 37 : 50}px ${SANS}`
    ctx.fillText(text, 128, i * 96 + 64)
  })
})
function label(text: string, width: number, height: number) {
  const geometry = sheet(width, height, 0.004)
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (LABELS.indexOf(text) + 1 - uv.getY(i)) / LABELS.length)
  return geometry
}

/** A manila folder with its tab, `slot` 0 to 2 from the left. */
function folderShape(slot: number) {
  const w = 0.39, h = 0.3, left = -w + 0.03 + slot * 0.245
  const shape = new Shape()
  shape.moveTo(-w, 0).lineTo(w, 0).lineTo(w, h).lineTo(left + 0.27, h).lineTo(left + 0.25, h + 0.062)
  shape.lineTo(left + 0.02, h + 0.062).lineTo(left, h).lineTo(-w, h).closePath()
  return new ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 })
}

export function drawer(): Model {
  const { group, add, sub, track, dispose } = workshop()
  const [W, H, D] = CABINET
  const pose = sub([0, -0.5, -0.05])
  pose.rotation.set(0.36, -0.36, 0)
  const paint = enamel(0x33435f, { roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.45 })
  const steel = metal(0xc9d0db, 0.3)
  const printed = matte(0xffffff, { map: track(labelSheet()), bumpScale: 0 })
  const inside = matte(0x1a2436, { roughness: 0.6, metalness: 0.4 })

  // The cabinet, dark behind the open drawer.
  add(new RoundedBoxGeometry(W, H, D, 5, 0.022), paint, [0, 0, -D / 2], pose)
  add(slab(W - 0.07, 0.385, 0.004, 0.01, 0.001), matte(0x05080f), [0, 0.202, 0.001], pose)

  const plate = (parent: Group, text: string, y: number, z: number) => {
    add(new RoundedBoxGeometry(W - 0.05, 0.385, 0.036, 5, 0.014), paint, [0, y, z], parent)
    // Pull: a bar on two posts.
    const bar = add(new CylinderGeometry(0.015, 0.015, 0.34, 20).rotateZ(Math.PI / 2), steel, [0, y - 0.075, z + 0.07], parent)
    for (const x of [-0.14, 0.14]) add(new CylinderGeometry(0.011, 0.011, 0.06, 14).rotateX(Math.PI / 2), steel, [x, 0, -0.03], bar)
    // Label in its steel holder.
    add(slab(0.29, 0.112, 0.014, 0.012, 0.004), steel, [0, y + 0.075, z + 0.022], parent)
    add(label(text, 0.25, 0.078), printed, [0, y + 0.075, z + 0.031], parent)
  }
  plate(pose, 'Archive', -0.205, 0.012)

  const tray = sub([0, 0.202, 0], pose)
  plate(tray, 'Digital Shelf', 0, PULL)
  add(new RoundedBoxGeometry(W - 0.1, 0.012, PULL, 2, 0.004), inside, [0, -0.17, PULL / 2], tray)
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - 0.055)
    add(new RoundedBoxGeometry(0.012, 0.25, PULL, 2, 0.005), paint, [x, -0.05, PULL / 2], tray)
    // The runner it slides on.
    add(new RoundedBoxGeometry(0.014, 0.045, PULL, 2, 0.005), steel, [x + side * 0.014, -0.1, PULL / 2 - 0.01], tray)
  }

  // Folders, each leaning on the one behind, with papers between them.
  const shapes = [0, 1, 2].map((slot) => track(folderShape(slot)))
  const card = MANILA.map((c) => matte(c))
  const paper = matte(0xf6f3ea)
  const sheaf = track(new RoundedBoxGeometry(0.72, 0.27, 0.014, 1, 0.002))
  FOLDERS.forEach((name, i) => {
    const folder = sub([0, -0.16, 0.05 + i * 0.052], tray)
    folder.rotation.x = -0.1 + ((i * 7) % 5) * 0.012
    const slot = i % 3
    add(shapes[slot], card[(i * 2) % 3], [0, 0, 0], folder)
    add(label(name, 0.19, 0.046), printed, [-0.39 + 0.03 + slot * 0.245 + 0.135, 0.329, 0.0075], folder)
    if (i % 2 === 0) add(sheaf, paper, [((i * 5) % 3 - 1) * 0.012, 0.145 + (i % 3) * 0.008, 0.018], folder)
  })

  fuse(tray, track)
  fuse(pose, track, [tray])

  // Files on their way up.
  const face = track(sheet(0.25, 0.33, 0.012))
  const back = track(slab(0.25, 0.33, 0.007, 0.012, 0.002))
  const files = (['pdf', 'photo', 'code'] as Kind[]).map((kind) => {
    const file = sub()
    add(back, paper, [0, 0, 0], file)
    add(face, matte(0xffffff, { map: track(page(kind)), bumpScale: 0, roughness: 0.6 }), [0, 0, 0.0045], file)
    return file
  })

  // The cloud in two layers, so files sink in between them. Each was rendered from a lit volume.
  const cloud = sub([0.02, 0.58, 0])
  const loader = new TextureLoader()
  const loads: Promise<unknown>[] = []
  const layer = (part: string, width: number, y: number, z: number, order: number): Mesh => {
    let done = () => {}
    loads.push(new Promise<void>((resolve) => { done = resolve }))
    const map = track(loader.load(`/models/cloud-${part}.webp`, done, undefined, done))
    map.colorSpace = SRGBColorSpace
    const mesh = add(new PlaneGeometry(width, width * 0.625), new MeshBasicMaterial({ map, color: new Color(1.3, 1.36, 1.46), transparent: true, depthWrite: false, toneMapped: false }), [0, y, z], cloud)
    mesh.renderOrder = order
    return mesh
  }
  const far = layer('back', 1.42, 0.05, -0.16, 1)
  const near = layer('front', 1.36, -0.02, 0.2, 2)

  return {
    group,
    dispose,
    ready: Promise.all(loads),
    update(_, t, p) {
      // The drawer slides open as the project arrives.
      const open = clamp01((p - 0.05) / 0.3)
      tray.position.z = -(1 - open * (2 - open)) * PULL * 0.8
      files.forEach((file, i) => {
        const u = ((t / LAP + i / files.length) % 1) * 1.15
        const rise = clamp01(u)
        const ease = rise * rise * (3 - 2 * rise)
        file.visible = open > 0.95 && u < 1
        file.position.set(Math.sin(ease * Math.PI) * (i - 1) * 0.3 - 0.1 * (1 - ease), -0.28 + ease * 0.8, 0.38 - ease * 0.36)
        file.rotation.set(0.3 - ease * 0.45, -0.46 + ease * 0.46 + Math.sin(ease * Math.PI) * (i - 1) * 0.5, Math.sin(ease * Math.PI * 2) * 0.12)
        file.scale.setScalar(Math.min(1, u * 9) * (1 - clamp01((u - 0.78) / 0.18) * 0.75))
      })
      far.position.x = Math.sin(t * 0.35) * 0.02
      near.position.x = Math.sin(t * 0.35 + 1.4) * 0.03
      cloud.position.y = 0.58 + Math.sin(t * 0.8) * 0.012
    },
  }
}
