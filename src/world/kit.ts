// Shared colours, real-world materials and helpers for the 3D models.
import {
  AdditiveBlending, CanvasTexture, Color, ExtrudeGeometry, Group, InstancedMesh, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping,
  BufferGeometry, Shape, ShapeGeometry, SRGBColorSpace, type Material, type MeshPhysicalMaterialParameters,
  type MeshStandardMaterialParameters, type Object3D,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const COLORS = {
  navy: 0x050b1a, surface: 0x0b1833, panel: 0x16305f, green: 0x7ee0a1,
  signal: 0x4d8dff, amber: 0xf2b25c, ice: 0xeaf1ff, steel: 0xc3cad6, gold: 0xf0b24a, dark: 0x171c26, red: 0xd8433f,
}
/** The page's own fonts, for writing on models. */
export const SANS = '"Plus Jakarta Sans Variable", system-ui, sans-serif'
export const MONO = '"Geist Mono Variable", ui-monospace, monospace'

export interface Model {
  group: Group
  /** p: how far the anchor has travelled up the screen, 0 at the bottom edge to 1 at the top. aspect: its width / height. */
  update?: (dt: number, t: number, p: number, aspect: number) => void
  dispose: () => void
  /** Settles once any downloaded parts are in place. */
  ready?: Promise<unknown>
}

type At = [number, number, number]
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

export function seeded(seed: number) {
  let s = (seed * 9301 + 49297) % 233280
  return () => (s = (s * 9301 + 49297) % 233280) / 233280
}

// ------------------------------------------------------------------ printed textures
/** A picture drawn on a canvas, for screens, labels, dials and paper. */
export function print(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Fine surface wear, drawn once and shared: it breaks up reflections, so metal and paper stop looking like plastic. */
const grains = new Map<string, CanvasTexture>()
function grain(kind: 'brushed' | 'cast') {
  let texture = grains.get(kind)
  if (texture) return texture
  const rand = seeded(kind.length)
  texture = print(512, 512, (ctx) => {
    ctx.fillStyle = '#bdbdbd'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 9000; i++) {
      const v = Math.floor(120 + rand() * 135)
      ctx.fillStyle = `rgba(${v},${v},${v},0.32)`
      if (kind === 'brushed') ctx.fillRect(rand() * 640 - 128, rand() * 512, 40 + rand() * 220, 1)
      else ctx.fillRect(rand() * 512, rand() * 512, 1 + rand() * 3, 1 + rand() * 3)
    }
  })
  texture.colorSpace = ''
  texture.wrapS = texture.wrapT = RepeatWrapping
  grains.set(kind, texture)
  return texture
}

// ------------------------------------------------------------------ materials
/** Bare metal: steel, aluminium, brass or gold, depending on the colour. */
export const metal = (color: number = COLORS.steel, roughness = 0.34, extra: MeshStandardMaterialParameters = {}) =>
  new MeshStandardMaterial({ color, metalness: 1, roughness, roughnessMap: grain('brushed'), bumpMap: grain('brushed'), bumpScale: 0.25, ...extra })
/** Glossy lacquer over colour: enamel badges, car paint, plastic cards. */
export const enamel = (color: number | string, extra: MeshPhysicalMaterialParameters = {}) =>
  new MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07, ...extra })
/** Dull surfaces: powder coating, rubber, card and paper. */
export const matte = (color: number, extra: MeshStandardMaterialParameters = {}) =>
  new MeshStandardMaterial({ color, roughness: 0.85, bumpMap: grain('cast'), bumpScale: 0.6, ...extra })
/** Clear glass: only its reflections are drawn, on top of whatever is behind it. */
export const glass = () =>
  new MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false })
/** Lamps and LEDs. */
export const glow = (color: number, intensity = 1.8) =>
  new MeshStandardMaterial({ color, emissive: new Color(color), emissiveIntensity: intensity, roughness: 0.35 })

// ------------------------------------------------------------------ shapes
/** Phones show models small: fewer facets look the same and build in a fraction of the time. */
const isSmall = window.matchMedia('(max-width: 899px)').matches
export function roundedRect(width: number, height: number, radius: number) {
  const x = width / 2, y = height / 2, r = radius
  const shape = new Shape()
  shape.moveTo(-x + r, -y)
  shape.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  shape.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  shape.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return shape
}
/** A flat rounded panel whose texture covers it exactly once. */
export function sheet(width: number, height: number, radius: number) {
  const geometry = new ShapeGeometry(roundedRect(width, height, radius), 10)
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / width + 0.5, uv.getY(i) / height + 0.5)
  return geometry
}
/** A thick rounded panel with softened edges, centred on its thickness. */
export const slab = (width: number, height: number, depth: number, radius: number, bevel = 0.012) =>
  shapeOnce(['slab', width, height, depth, radius, bevel].join(), () => shapeSlab(width, height, depth, radius, bevel))
/** A box with rounded edges. */
export const roundedBox = (width: number, height: number, depth: number, segments: number, radius: number) =>
  shapeOnce(['box', width, height, depth, segments, radius].join(), () => new RoundedBoxGeometry(width, height, depth, segments, radius))

/** Models repeat the same few parts many times: each is shaped once, and copies are handed out. */
const shapes = new Map<string, BufferGeometry>()
function shapeOnce(key: string, make: () => BufferGeometry) {
  let shape = shapes.get(key)
  if (!shape) shapes.set(key, shape = make())
  return new BufferGeometry().copy(shape)
}
function shapeSlab(width: number, height: number, depth: number, radius: number, bevel: number) {
  const body = Math.max(0.001, depth - bevel * 2)
  return new ExtrudeGeometry(roundedRect(width - bevel * 2, height - bevel * 2, radius), {
    depth: body, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: isSmall ? 2 : 4, curveSegments: isSmall ? 6 : 14,
  }).translate(0, 0, -body / 2)
}

// ------------------------------------------------------------------ assembling models
/** Joins the still parts under `parent` into one mesh per material, so the graphics card draws them in a few strokes. */
export function fuse(parent: Object3D, track: <T extends { dispose(): void }>(x: T) => T, moving: Object3D[] = []) {
  parent.updateMatrixWorld(true)
  const home = parent.matrixWorld.clone().invert()
  const parts = new Map<Material, Mesh[]>()
  const collect = (o: Object3D) => {
    if (moving.includes(o)) return
    if (o instanceof Mesh && !(o instanceof InstancedMesh) && !Array.isArray(o.material)) parts.set(o.material, [...(parts.get(o.material) ?? []), o])
    o.children.forEach(collect)
  }
  parent.children.forEach(collect)
  for (const [material, meshes] of parts) {
    if (meshes.length < 2) continue
    const pieces = meshes.map((mesh) => {
      const piece: BufferGeometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      return piece.applyMatrix4(home.clone().multiply(mesh.matrixWorld))
    })
    const joined = new Mesh(track(mergeGeometries(pieces)), material)
    joined.castShadow = joined.receiveShadow = meshes[0].castShadow
    pieces.forEach((piece) => piece.dispose())
    meshes.forEach((mesh) => mesh.removeFromParent())
    parent.add(joined)
  }
}

/** Collects geometries/materials/textures so a model can free its GPU memory. */
export function tracker() {
  const items = new Set<{ dispose(): void }>()
  const track = <T extends { dispose(): void }>(x: T) => (items.add(x), x)
  return { track, dispose: () => items.forEach((i) => i.dispose()) }
}

/** A bench for assembling a model out of parts: `add` places a mesh and remembers what to free. */
export function workshop() {
  const { track, dispose } = tracker()
  const group = new Group()
  const add = (geometry: BufferGeometry, material: Material | Material[], at: At = [0, 0, 0], parent: Object3D = group) => {
    const materials = [material].flat()
    materials.forEach(track)
    const mesh = new Mesh(track(geometry), material)
    mesh.position.set(...at)
    mesh.castShadow = mesh.receiveShadow = !materials.some((m) => m.transparent)
    parent.add(mesh)
    return mesh
  }
  const sub = (at: At = [0, 0, 0], parent: Object3D = group) => {
    const child = new Group()
    child.position.set(...at)
    parent.add(child)
    return child
  }
  return { group, add, sub, track, dispose }
}
