const FILES = ['carton', 'chemistry', 'circuit-board', 'crate', 'desk', 'desk-lamp', 'hacker', 'harish', 'laptop', 'magnifier', 'sack', 'tux']

/** The first screen's picture and lettering, ready to show: a page that opens without them visibly fills in. */
export function fetchFirstScreen(picture: string | null | undefined) {
  const waits: Promise<unknown>[] = ['800 1em "Mona Sans Variable"', '500 1em "Plus Jakarta Sans Variable"', '600 1em "Geist Mono Variable"'].map((font) => document.fonts.load(font))
  if (picture) {
    const img = new Image()
    img.fetchPriority = 'high'
    img.src = picture
    waits.push(img.decode())
  }
  return Promise.allSettled(waits)
}

/** Downloads the 3D code and files at once, side by side, so nothing waits for its turn later. */
export function fetchWorld() {
  for (const name of FILES) {
    const link = document.createElement('link')
    Object.assign(link, { rel: 'preload', as: 'fetch', href: `/models/${name}.glb`, crossOrigin: 'anonymous', fetchPriority: 'low' })
    document.head.append(link)
  }
  return Promise.all([import('./world'), import('./backdrop'), import('@/sections/skills/portrait-model')])
}
