import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

/** Names the 3D code in the page itself, so browsers download it alongside the rest instead of after it. */
const preload3d: Plugin = {
  name: 'preload-3d',
  transformIndexHtml: {
    order: 'post',
    handler(_, { bundle }) {
      if (!bundle) return
      const files = new Set<string>()
      const add = (file: string) => {
        const chunk = bundle[file]
        if (chunk?.type !== 'chunk' || chunk.isEntry || files.has(file)) return
        files.add(file)
        chunk.imports.forEach(add)
      }
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === 'chunk' && /\/src\/world\/(world|backdrop)\.ts$/.test(chunk.facadeModuleId ?? '')) add(chunk.fileName)
      }
      return [...files].map((file) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${file}` }, injectTo: 'head' as const }))
    },
  },
}

// https://vite.dev/config/
export default defineConfig({
  // Two dev servers on one cache overwrite each other's modules; a second one sets VITE_CACHE_DIR.
  cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  // The 3D code loads lazily; prepare it at startup so it never triggers a mid-session rebuild.
  optimizeDeps: { include: ['three', 'three/examples/jsm/geometries/RoundedBoxGeometry.js', 'three/examples/jsm/loaders/SVGLoader.js', 'three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/libs/meshopt_decoder.module.js', 'three/examples/jsm/utils/BufferGeometryUtils.js'] },
  plugins: [react(), preload3d],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: false,
  },
})
