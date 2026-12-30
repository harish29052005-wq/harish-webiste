// Photoreal models: textured meshes in public/models, downloaded when their section comes near.
import { Box3, Group, Mesh, Vector3, type Material, type Object3D, type Texture } from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

interface ScanOptions {
  /** Radius of the sphere the model fills. */
  size?: number
  /** Turns the model's front toward the reader. */
  turn?: [number, number, number]
  /** Adjusts parts once the model has arrived. */
  onLoad?: (root: Object3D) => void
}

/** Returns an empty group at once and fills it, centred and scaled, when the file arrives. */
export function scan(file: string, { size = 1, turn = [0, 0, 0], onLoad }: ScanOptions = {}) {
  const group = new Group()
  let isDisposed = false
  let root: Object3D | null = null
  /** Resolves once the model stands in `group`: the turned holder, and the model's bounds inside it. */
  const ready = loader.loadAsync(`/models/${file}.glb`).then(({ scene }) => {
    root = scene
    if (isDisposed) return release(scene)
    const box = new Box3().setFromObject(scene)
    const scale = (size * 2) / box.getSize(new Vector3()).length()
    const centre = box.getCenter(new Vector3())
    scene.position.copy(centre).multiplyScalar(-scale)
    scene.scale.multiplyScalar(scale)
    const pose = new Group()
    pose.rotation.set(...turn)
    pose.add(scene)
    eachMesh(scene, (mesh) => { mesh.castShadow = mesh.receiveShadow = true })
    onLoad?.(scene)
    group.add(pose)
    const place = (v: Vector3) => v.sub(centre).multiplyScalar(scale)
    return { pose, bounds: { min: place(box.min), max: place(box.max) } }
  }).catch((e: unknown) => console.warn(`3D model ${file} unavailable:`, e))
  return {
    group,
    ready,
    dispose() {
      isDisposed = true
      if (root) release(root)
    },
  }
}

export function eachMesh(root: Object3D, visit: (mesh: Mesh) => void) {
  const meshes: Mesh[] = []
  root.traverse((o) => { if (o instanceof Mesh) meshes.push(o) })
  meshes.forEach(visit)
}

function release(root: Object3D) {
  eachMesh(root, (mesh) => {
    mesh.geometry.dispose()
    for (const material of [mesh.material].flat() as Material[]) {
      for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) (value as Texture).dispose()
      material.dispose()
    }
  })
}
