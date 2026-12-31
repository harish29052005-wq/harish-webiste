/** Downloads the 3D code early, so it is there when the layers mount. */
export const fetchWorld = () => Promise.all([import('./world'), import('./backdrop'), import('@/sections/skills/portrait-model')])
