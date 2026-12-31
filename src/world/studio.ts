// Photo-studio lighting shared by both 3D layers: softboxes in a dark room, reflected by every surface.
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial,
  PlaneGeometry, PMREMGenerator, Scene, type Camera, type Object3D, type WebGLRenderer,
} from 'three'

/** [width, height, position, colour, brightness] of each softbox; all of them face the middle of the room. */
const SOFTBOXES: [number, number, [number, number, number], number, number][] = [
  [7, 7, [0, 9.5, 2], 0xffffff, 6],
  [2.6, 9, [-9, 2, 3], 0xdfeaff, 6],
  [2.6, 9, [9, 2, 2], 0xffead0, 5.5],
  [16, 10, [0, 3, 10], 0xf2f5ff, 0.8], // what a surface facing the reader mirrors
  [2, 8, [-7, 1, -7], 0x6f9dff, 9],
  [2, 8, [7, 0, -7], 0xffc987, 6],
]

export function lightStudio(renderer: WebGLRenderer, scene: Scene) {
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  // Reading compile logs makes the page wait for the graphics driver.
  renderer.debug.checkShaderErrors = import.meta.env.DEV

  const room = new Scene()
  const made: { dispose(): void }[] = []
  const place = (geometry: BoxGeometry | PlaneGeometry, material: MeshBasicMaterial) => {
    made.push(geometry, material)
    const mesh = new Mesh(geometry, material)
    room.add(mesh)
    return mesh
  }
  place(new BoxGeometry(24, 24, 24), new MeshBasicMaterial({ color: 0x1a2336, side: BackSide }))
  for (const [width, height, at, color, brightness] of SOFTBOXES) {
    const box = place(new PlaneGeometry(width, height), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(brightness) }))
    box.position.set(...at)
    box.lookAt(0, 0, 0)
  }
  const pmrem = new PMREMGenerator(renderer)
  const target = pmrem.fromScene(room, 0.02)
  pmrem.dispose()
  made.forEach((m) => m.dispose())
  scene.environment = target.texture

  const key = new DirectionalLight(0xfff1dc, 1.7)
  key.position.set(5, 7, 9)
  const rim = new DirectionalLight(0x7fa8ff, 2)
  rim.position.set(-7, 2, -5)
  scene.add(key, rim, new HemisphereLight(0xcfdcff, 0x0a1020, 0.5))
  return { key, dispose: () => target.dispose() }
}

const SLOW_MS = 20
const SAMPLE = 50
let sampled = 0
let sampleTime = 0
let slowness = 0
const paceListeners = new Set<(slowness: number) => void>()
/** Calls back with 1, 2, 3 when the device can't keep up, so each layer can draw a little less. */
export function onSlow(listener: (slowness: number) => void) {
  paceListeners.add(listener)
  return () => { paceListeners.delete(listener) }
}
/** Give it the time of every frame that did no loading work. */
export function countFrame(ms: number) {
  if (ms > 200 || slowness === 3) return // a hidden tab, or nothing left to lower
  sampleTime += ms
  if (++sampled < SAMPLE) return
  if (sampleTime / sampled > SLOW_MS) {
    slowness++
    paceListeners.forEach((listener) => listener(slowness))
  }
  sampled = sampleTime = 0
}

let finishModels = () => {}
/** Settles once the page's own models are made: decoration in the distance waits for them. */
export const modelsMade = new Promise<void>((resolve) => { finishModels = resolve })
export const reportModelsMade = () => finishModels()

let lastJob: Promise<unknown> = Promise.resolve()
interface Program { isReady(): boolean; getUniforms(): unknown }
/**
 * Compiles an object's shaders ahead of its first draw, without holding up the page.
 * One object at a time across both 3D layers: they share a graphics driver, and a draw waits for whatever it is still compiling.
 * Behind the opening nobody sees a draw wait, so there they go in together (`isTogether`) and use every processor core.
 */
export function prepare(renderer: WebGLRenderer, object: Object3D, camera: Camera, scene: Scene, isTogether = false) {
  const compile = async () => {
    const materials = [...renderer.compile(object, camera, scene)]
    const programs = new Set(materials.map((m) => (renderer.properties.get(m) as { currentProgram?: Program }).currentProgram).filter((p) => p !== undefined))
    // Most models share shaders that are already there, and need no wait at all.
    while ([...programs].some((program) => !program.isReady())) await new Promise((next) => setTimeout(next, 4))
    // Three.js reads each program's inputs at its first draw; reading them now is instant.
    programs.forEach((program) => program.getUniforms())
  }
  const job = isTogether ? compile() : lastJob.then(compile)
  lastJob = Promise.allSettled([lastJob, job])
  return job
}
