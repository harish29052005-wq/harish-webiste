// Real logos as solid objects: enamelled signs for the programming languages, struck coins for the Linux distributions.
import { ExtrudeGeometry, LatheGeometry, Vector2, type Group, type Material, type Shape } from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { enamel, metal, workshop, type Model } from './kit'
import { LOGOS, type LogoName } from './logo-paths'
import { tux } from './scan-models'

const LANGUAGES: LogoName[] = ['python', 'cplusplus', 'javascript', 'c', 'html5', 'sqlite', 'css', 'gnubash']
const DISTROS: LogoName[] = ['ubuntu', 'fedora', 'kalilinux', 'debian', 'archlinux', 'linuxmint', 'opensuse', 'redhat', 'manjaro', 'nixos']

/** Extrudes a logo's outline into `parent`, centred, about 0.9 in radius: enamel on the faces, `edge` round the sides. */
function buildLogo(name: LogoName, parent: Group, add: ReturnType<typeof workshop>['add'], edge: Material, depth = 3.2) {
  const { d, color } = LOGOS[name]
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${d}"/></svg>`)
  const shapes = svg.paths.flatMap((path) => path.toShapes())
  // One solid per colour, however many outlines the logo has.
  const cast = (outlines: Shape[], paint: string) => {
    if (outlines.length === 0) return
    const geometry = new ExtrudeGeometry(outlines, { depth, bevelEnabled: true, bevelThickness: 0.42, bevelSize: 0.16, bevelSegments: 5, curveSegments: 8 })
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 24, uv.getY(i) / 24)
    // SVG's y axis points down; turning the shape over keeps it unmirrored.
    geometry.translate(-12, -12, -depth / 2).rotateX(Math.PI).scale(1 / 13, 1 / 13, 1 / 13)
    add(geometry, [enamel(paint, { metalness: 0.72, roughness: 0.3 }), edge], [0, 0, 0], parent)
  }
  // Python's lower snake is yellow.
  const isLower = (shape: Shape) => {
    const ys = shape.getPoints(4).map((v) => v.y)
    return name === 'python' && (Math.min(...ys) + Math.max(...ys)) / 2 > 12
  }
  cast(shapes.filter((shape) => !isLower(shape)), color)
  if (name === 'python') cast(shapes.filter(isLower), '#FFD43B')
}

export function logo(name: LogoName): Model {
  const { group, add, dispose } = workshop()
  buildLogo(name, group, add, metal())
  return { group, dispose }
}

// ------------------------------------------------------------------ languages: a wide carousel of logos
export function languages(): Model {
  const { group, add, sub, dispose } = workshop()
  const steel = metal()
  const items = LANGUAGES.map((name) => {
    const item = sub()
    buildLogo(name, item, add, steel)
    return item
  })
  return {
    group,
    dispose,
    update(_, t, p, aspect) {
      const isNarrow = aspect < 2.4 // a phone: smaller logos on a rounder ring, so they do not crowd
      items.forEach((item, i) => {
        const a = (i / items.length) * Math.PI * 2 + t * 0.16 + p * 1.6
        const depth = Math.sin(a)
        item.position.set(Math.cos(a) * (aspect * 0.9 - (isNarrow ? 0.3 : 0.5)), -depth * (isNarrow ? 0.5 : 0.32) + Math.sin(t * 0.9 + i) * 0.05, depth * 1.1)
        item.scale.setScalar(isNarrow ? aspect * 0.15 : Math.min(0.5, aspect * 0.2))
        item.rotation.set(0.08, Math.cos(a) * 0.55 + Math.sin(t * 0.7 + i * 2) * 0.25, 0)
      })
    },
  }
}

// ------------------------------------------------------------------ Tux with the Linux family circling it
/** A point on a racetrack `reach` wide each way with ends of radius `r`; `k` runs evenly round it, 0 to 1. */
function track(k: number, reach: number, r: number): [number, number] {
  const run = 2 * Math.max(0, reach - r)
  const bend = Math.PI * r
  const d = (k - Math.floor(k)) * 2 * (run + bend)
  const side = d < run + bend ? 1 : -1
  const s = side > 0 ? d : d - run - bend
  if (s < run) return [side * (s - run / 2), side * r]
  const a = (s - run) / r
  return [side * (run / 2 + Math.sin(a) * r), side * Math.cos(a) * r]
}

export function distros(): Model {
  const { group, add, sub, dispose } = workshop()
  const bird = tux()
  group.add(bird.group)
  const steel = metal()
  const dark = metal(0x66738f, 0.4)
  // A coin's cross-section: flat field, raised rim, rounded edge; the same on both sides.
  const half: [number, number][] = [[0, 0.05], [1.12, 0.05], [1.15, 0.12], [1.22, 0.14], [1.29, 0.12], [1.31, 0.06]]
  const profile = [...half, ...[...half].reverse().map(([x, y]) => [x, -y])].map(([x, y]) => new Vector2(x, y))
  const coin = new LatheGeometry(profile.reverse(), 72).rotateX(Math.PI / 2)
  const items = DISTROS.map((name) => {
    const item = sub()
    add(coin, dark, [0, 0, 0], item)
    const face = sub([0, 0, 0.1], item)
    buildLogo(name, face, add, steel, 1.4)
    return item
  })
  return {
    group,
    ready: bird.ready,
    dispose: () => { bird.dispose(); dispose() },
    update(dt, t, p, aspect) {
      bird.update?.(dt, t, p, aspect)
      // The badges circle the bird: along the top behind it, then down and across in front.
      const reach = Math.min(2.3, aspect * 0.9 - 0.3)
      items.forEach((item, i) => {
        const [x, y] = track(i / items.length + t * 0.02 + p * 0.22, reach, Math.min(0.74, reach))
        item.position.set(x, y * 0.8, -y * 1.35)
        item.scale.setScalar(Math.min(0.25, reach * 0.15))
        item.rotation.set(0.05, Math.sin(t * 0.8 + i) * 0.45, 0)
      })
    },
  }
}
