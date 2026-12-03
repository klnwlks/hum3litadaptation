import { CylinderGeometry } from 'three'
import type { ModelPart, Thing } from '../../engine/types'
import { tex } from '../room'

const CEILING_HEIGHT = 2.35
const STONE = '#88817a'
export const galleryCeiling = {
  height: CEILING_HEIGHT,
  color: STONE,
  image: tex([
    `<rect width="16" height="16" fill="${STONE}"/>`,
    '<path d="M0 0h16v1H1v15H0z" fill="#57524d"/>',
    '<path d="M1 1h15v1H2v14H1z" fill="#9a9187"/>',
    '<path d="M15 2h1v14H2v-1h13z" fill="#716a63"/>',
    '<path d="M5 4h3v1H5zM9 11h2v1H9zM4 12h1v1H4zM11 6h2v1h-2z" fill="#7b746d"/>',
  ].join('')),
}

// Share the low-sided housings between fixtures; the diffuser is brighter than its metal trim.
const fixture: readonly ModelPart[] = [
  { geometry: new CylinderGeometry(0.205, 0.17, 0.075, 8), position: [0, -0.0375, 0], color: '#544334', psx: true },
  { geometry: new CylinderGeometry(0.126, 0.126, 0.012, 8), position: [0, -0.076, 0], color: '#ffe4b9', emission: 1, psx: true },
]

// Gallery halls are lit in pools rather than evenly; doorways and the central core stay dark.
export const galleryLights: Thing[] = [
  [3.6, 2.35, 1.35], [9.1, 2.45, 0.75], [14.6, 2.40, 1.20],
  [15.7, 7.75, 0.95], [15.2, 12.90, 1.05],
  [9.15, 18.5, 0.95], [11.45, 20.25, 1.20], [16.45, 19.45, 1.20],
  [2.5, 7.65, 0.85], [3.65, 11.4, 0.70], [2.6, 15.55, 0.78], [3.4, 19.55, 0.65],
].map(([x, y, intensity], i) => ({
  id: `gallery_downlight_${i + 1}`,
  at: { x: x - 0.5, y: y - 0.5 },
  elevation: CEILING_HEIGHT,
  color: '#544334',
  solid: false,
  lines: [],
  model: fixture,
  light: { color: '#ffead0', intensity, radius: 3.75 },
}))
