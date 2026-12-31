import { Texture } from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/** Loads the files in public/models. */
export const glbLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register((parser) => {
  // The loader gives each picture inside a file a web address and fetches it back, which holds up the page on a
  // busy computer. Decoding the bytes where they are gives the same picture, off the main thread.
  const pictures = new Map<number, Promise<Texture>>()
  parser.loadImageSource = (index: number) => {
    const known = pictures.get(index)
    if (known) return known.then((texture) => texture.clone())
    const { bufferView, mimeType } = parser.json.images[index]
    const picture = parser.getDependency('bufferView', bufferView)
      .then((bytes: ArrayBuffer) => createImageBitmap(new Blob([bytes], { type: mimeType }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then((bitmap: ImageBitmap) => {
        const texture = new Texture(bitmap)
        texture.needsUpdate = true
        return texture
      })
    pictures.set(index, picture)
    return picture
  }
  return { name: 'direct-pictures' }
})
