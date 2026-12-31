// Harish in 3D: a bust shaped and coloured from the profile photo. The head turns on the neck to look at the pointer.
import { DirectionalLight, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, OrthographicCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const FILE = '/models/harish.glb'
/** The photo was taken from the front, so the model is only shown from where the photo is true. */
const MAX_YAW = 0.42
const MAX_PITCH = 0.16
/** How much of the photo's height the canvas shows, and where its lower edge sits. */
const VIEW_HEIGHT = 0.96
const VIEW_BOTTOM = -0.36

export async function createPortrait(canvas: HTMLCanvasElement) {
  const { scene: root } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(FILE)
  root.updateMatrixWorld(true)
  let source: Mesh | undefined
  root.traverse((o) => { if (o instanceof Mesh) source ??= o })
  if (!source) throw new Error(`${FILE} holds no mesh`)

  // The file stores compact positions; the neck below needs them in real units.
  const geometry = source.geometry
  const packed = geometry.getAttribute('position')
  const position = new Float32BufferAttribute(new Float32Array(packed.count * 3), 3)
  for (let i = 0; i < packed.count; i++) position.setXYZ(i, packed.getX(i), packed.getY(i), packed.getZ(i))
  geometry.setAttribute('position', position.applyMatrix4(source.matrixWorld))

  const { map } = source.material as MeshStandardMaterial
  if (map) map.anisotropy = 8
  // The photo brings its own light; the lamps only add what changes as the head turns.
  const material = new MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.78, roughness: 0.85, side: DoubleSide })
  const look = { value: [0, 0] }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.look = look
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform vec2 look;
        // Shoulders follow part of the way; the neck twists between them and the head.
        mat3 neck(float y) {
          float bend = smoothstep(-0.2, -0.04, y), yaw = look.x * mix(0.4, 1.0, bend), pitch = look.y * bend;
          float c = cos(yaw), s = sin(yaw), a = cos(pitch), b = sin(pitch);
          return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * mat3(1.0, 0.0, 0.0, 0.0, a, b, 0.0, -b, a);
        }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = neck(position.y) * objectNormal;')
      .replace('#include <begin_vertex>', 'const vec3 pivot = vec3(0.0, -0.1, -0.2);\nvec3 transformed = neck(position.y) * (position - pivot) + pivot;')
  }

  const scene = new Scene()
  const key = new DirectionalLight(0xfff0dc, 0.75)
  key.position.set(1.2, 1, 2)
  const rim = new DirectionalLight(0x5f95ff, 2.2)
  rim.position.set(-3, 1, -0.6)
  scene.add(new Mesh(geometry, material), key, rim)

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  const camera = new OrthographicCamera(-1, 1, VIEW_BOTTOM + VIEW_HEIGHT, VIEW_BOTTOM, 0.1, 10)
  camera.position.z = 3

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.setSize(width, height, false)
    camera.right = (VIEW_HEIGHT * width) / height / 2
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v))
  return {
    /** Turns the head toward a direction in radians, easing there over a few frames. */
    turnTo(yaw: number, pitch: number, dt: number) {
      const ease = 1 - Math.exp(-dt * 5)
      const [x, y] = look.value
      look.value = [x + (clamp(yaw, MAX_YAW) - x) * ease, y + (clamp(pitch, MAX_PITCH) - y) * ease]
      renderer.render(scene, camera)
    },
    dispose() {
      observer.disconnect()
      geometry.dispose()
      material.dispose()
      map?.dispose()
      renderer.dispose()
    },
  }
}
