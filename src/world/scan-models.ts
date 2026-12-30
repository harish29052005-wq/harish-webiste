// Models built around a photoreal mesh from public/models (sources in CREDITS.txt there).
import { BoxGeometry, Color, CylinderGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3, type MeshPhysicalMaterial, type Object3D } from 'three'
import { clamp01, enamel, glass, matte, MONO, print, tracker, workshop, type Model } from './kit'
import { eachMesh, scan } from './scans'

const materialOf = (mesh: Mesh) => mesh.material as MeshStandardMaterial
const polish = (roughness: number, metalness: number, tint = 0xffffff) => (root: Object3D) =>
  eachMesh(root, (mesh) => { Object.assign(materialOf(mesh), { roughness, metalness }).color.set(tint) })

export const hacker = (): Model => {
  const model = scan('hacker', { size: 1.24, turn: [0, -Math.PI / 2, 0] })
  const { group } = model
  // Breathing, and now and then a glance up from the screen.
  return { ...model, update: (_, t) => { group.scale.y = 1 + Math.sin(t * 1.5) * 0.006; group.rotation.x = Math.sin(t * 0.5) * 0.025 } }
}

export const gavel = (): Model => scan('gavel', { size: 1.05, turn: [0.12, -2.35, 0], onLoad: polish(0.42, 0.05, 0xb88f78) })
export const masks = (): Model => scan('masks', { size: 1.1, turn: [0, -Math.PI / 2, 0], onLoad: polish(0.36, 0.85) })

export const bus = (): Model => {
  const model = scan('bus', { size: 1.12, turn: [0.16, -2.3, 0], onLoad: polish(0.38, 0.1) })
  return { ...model, update: (_, t) => { model.group.position.y = Math.abs(Math.sin(t * 6)) * 0.006 } }
}

/** The Linux logo as a solid: its painted parts keep their paint, every part gets its own finish. */
export const tux = (): Model => {
  const { track, dispose } = tracker()
  const finishes: Record<string, MeshPhysicalMaterial> = {
    body: enamel(0xffffff, { roughness: 0.55, specularIntensity: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 0.6 }),
    black: enamel(0x020203, { roughness: 0.55, specularIntensity: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 0.6 }),
    eyes: enamel(0xffffff, { roughness: 0.25 }),
    pupils: enamel(0x020203, { roughness: 0.08 }),
    upper: enamel(0xffffff, { roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.6 }),
    lower: enamel(0xffffff, { roughness: 0.45, clearcoat: 0.4, envMapIntensity: 0.6 }),
    feet: enamel(0xf0a004, { roughness: 0.45, clearcoat: 0.45, clearcoatRoughness: 0.22, envMapIntensity: 0.6 }),
  }
  Object.values(finishes).forEach(track)
  const model = scan('tux', {
    size: 1.34,
    onLoad: (root) => eachMesh(root, (mesh) => {
      const painted = materialOf(mesh)
      const finish = finishes[painted.name]
      if (!finish) return
      if (painted.map) finish.map = track(painted.map)
      mesh.material = finish
    }),
  })
  return {
    ...model,
    dispose: () => { model.dispose(); dispose() },
    // Sits and looks around, rocking a little.
    update(_, t) { model.group.rotation.set(0, Math.sin(t * 0.45) * 0.28, Math.sin(t * 1.3) * 0.02) },
  }
}

export const camera = (): Model => {
  const model = scan('security-camera', { size: 1.05 })
  // Sweeps the room, resting at each end.
  return { ...model, update: (_, t) => { model.group.rotation.set(0.12, 0.75 + Math.max(-0.5, Math.min(0.5, Math.sin(t * 0.55) * 0.8)), 0) } }
}

export const chemistry = (): Model =>
  scan('chemistry', {
    size: 1.05,
    turn: [0.16, -0.25, 0],
    onLoad: (root) => eachMesh(root, (mesh) => {
      const old = materialOf(mesh)
      if (!old.name.endsWith('glass')) return
      mesh.material = new MeshStandardMaterial({ map: old.map, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.5, envMapIntensity: 2.2, depthWrite: false })
      mesh.castShadow = false
      old.dispose()
      // Reagents in the empty glassware: radius, height, where it stands (metres, in the scan), colour.
      for (const [radius, height, x, z, color] of [[0.037, 0.062, 0.09, 0.05, 0x1f6bff], [0.0235, 0.036, -0.02, 0.09, 0xff9b21], [0.0165, 0.17, 0.17, -0.05, 0x2fc46b]] as const) {
        const liquid = new Mesh(new CylinderGeometry(radius, radius, height, 40), new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.22, roughness: 0.15, transparent: true, opacity: 0.86 }))
        liquid.position.set(x, 0.006 + height / 2, z)
        root.add(liquid)
      }
    }),
  })

// ------------------------------------------------------------------ bug hunt: a circuit board under a magnifying glass
export function bug(): Model {
  const board = scan('circuit-board', { size: 1, turn: [1.05, 0, 0.35] })
  const lens = scan('magnifier', {
    size: 0.62,
    turn: [-0.35, 0.15, 0.75],
    onLoad: (root) => eachMesh(root, (mesh) => {
      if (!materialOf(mesh).name.endsWith('lense')) return
      materialOf(mesh).dispose()
      mesh.material = glass()
      mesh.castShadow = false
    }),
  })
  const { group, dispose } = workshop()
  group.add(board.group, lens.group)
  return {
    group,
    ready: Promise.all([board.ready, lens.ready]),
    dispose: () => { board.dispose(); lens.dispose(); dispose() },
    update(_, t) { lens.group.position.set(0.12 + Math.cos(t * 0.6) * 0.2, Math.sin(t * 0.9) * 0.16, 0.62) },
  }
}

// ------------------------------------------------------------------ Digital Shelf: binders on a steel rack, one always being fetched
export function shelf(): Model {
  const { track, dispose } = tracker()
  const rack = scan('shelves', { size: 1.12, turn: [0.08, -0.42, 0] })
  const PER_ROW = 9, ROWS = 4
  const spine = track(print(64, 256, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 64, 256)
    ctx.fillStyle = '#efe9dc'
    ctx.fillRect(10, 34, 44, 96)
    ctx.fillStyle = '#3a4152'
    for (let i = 0; i < 4; i++) ctx.fillRect(16, 52 + i * 17, [32, 26, 30, 18][i], 5)
    ctx.fillStyle = '#20242e'
    ctx.beginPath()
    ctx.arc(32, 196, 12, 0, Math.PI * 2)
    ctx.fill()
  }))
  const cloth = track(matte(0xffffff))
  const label = track(matte(0xffffff, { map: spine }))
  const colors = [0x132544, 0x4a1817, 0x101217, 0x6e4a1c, 0x16302a, 0x363b45].map((c) => new Color(c))
  const box = track(new BoxGeometry(1, 1, 1))
  const at = new Matrix4()
  const place: { x: number; y: number; w: number; h: number }[] = []
  let binders: InstancedMesh | null = null
  let depth = 0
  const set = (i: number, pull: number) => {
    const { x, y, w, h } = place[i]
    binders!.setMatrixAt(i, at.makeScale(w, h, depth).setPosition(x, y + h / 2, pull * depth))
  }
  // The binders are sized from the rack itself, once it has loaded.
  const ready = rack.ready.then((root) => {
    if (!root) return
    const { min, max } = root.bounds
    const size = new Vector3().subVectors(max, min)
    depth = size.z * 0.72
    binders = new InstancedMesh(box, [cloth, cloth, cloth, cloth, label, cloth], PER_ROW * ROWS)
    binders.castShadow = binders.receiveShadow = true
    for (let i = 0; i < PER_ROW * ROWS; i++) {
      const w = (size.x * 0.84) / PER_ROW
      const row = Math.floor(i / PER_ROW)
      place.push({
        x: (i % PER_ROW - (PER_ROW - 1) / 2) * w, y: min.y + size.y * (0.045 + row * 0.2425),
        w: w * 0.93, h: size.y * (0.165 + ((i * 7) % 3) * 0.006),
      })
      set(i, 0)
      binders.setColorAt(i, colors[(i * 5 + row * 2) % colors.length])
    }
    root.pose.add(binders)
  })
  return {
    group: rack.group,
    ready,
    dispose: () => { binders?.dispose(); rack.dispose(); dispose() },
    update(_, t) {
      if (!binders) return
      const turn = Math.floor(t / 2.4)
      set((turn * 13) % place.length, Math.sin(clamp01(((t / 2.4) % 1) * 1.15) * Math.PI) * 0.7)
      binders.instanceMatrix.needsUpdate = true
    },
  }
}

// ------------------------------------------------------------------ a laptop, typing real commands
const SESSION: [string, string][] = [
  ['whoami', 'harish'], ['uname -o', 'GNU/Linux'], ['nmap -sV localhost', '443/tcp open  https'], ['git push origin main', 'main -> main'], ['systemctl status api', 'active (running)'],
]

export function terminal(): Model {
  const { track, dispose } = tracker()
  const script = SESSION.map(([command, reply]) => ({ command, reply, length: command.length + 14 }))
  const total = script.reduce((n, s) => n + s.length, 0) + 24
  let drawn = -1
  let ctx!: CanvasRenderingContext2D
  const screen = track(print(800, 652, (c) => { ctx = c }))
  const draw = (at: number) => {
    ctx.fillStyle = '#04070f'
    ctx.fillRect(0, 0, 800, 652)
    ctx.font = `500 44px ${MONO}`
    let y = 76
    for (const { command, reply, length } of script) {
      if (at < 0) break
      ctx.fillStyle = '#5ef08f'
      ctx.fillText('$', 34, y)
      ctx.fillStyle = '#eaf1ff'
      ctx.fillText(command.slice(0, at) + (at <= length ? '▌' : ''), 74, y)
      if (at > command.length + 4) {
        ctx.fillStyle = '#f2b25c'
        ctx.fillText(reply, 74, y + 54)
      }
      y += 120
      at -= length
    }
    screen.needsUpdate = true
  }
  const laptop = scan('laptop', {
    size: 1.08,
    turn: [0.18, -0.35, 0],
    onLoad: (root) => {
      const panels: Mesh[] = []
      eachMesh(root, (mesh) => {
        if (materialOf(mesh).name.endsWith('screen')) panels.push(mesh)
        else materialOf(mesh).color.set(0x4a515f) // the scan is a pale grey; this is graphite
      })
      for (const panel of panels) {
        panel.geometry.computeBoundingBox()
        const { min, max } = panel.geometry.boundingBox!
        // Lit from inside, under real glass: the panel keeps its reflections.
        const lit = track(new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 1.25, roughness: 0.4 }))
        const face = new Mesh(track(new PlaneGeometry(max.x - min.x, max.y - min.y)), lit)
        face.position.set((min.x + max.x) / 2, (min.y + max.y) / 2, max.z + (max.x - min.x) * 0.002)
        panel.add(face)
      }
    },
  })
  return {
    group: laptop.group,
    ready: laptop.ready,
    dispose: () => { laptop.dispose(); dispose() },
    update(_, t) {
      const at = Math.floor(t * 11) % total
      if (at !== drawn) draw(drawn = at)
    },
  }
}
