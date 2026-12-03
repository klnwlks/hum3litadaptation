import { BoxGeometry, PlaneGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Side, Thing, Vec } from '../../engine/types'
import { tex } from '../room'

// Painted scenic flats: pinned cutouts, visible joins and a horizon printed slightly out of register.
const skies = {
  bedroom: tex([
    '<path fill="#ba7169" d="M0 0h64v32H0z"/><path fill="#e5a486" d="M0 9h64v15H0z"/>',
    '<path fill="#463943" d="M0 23h27v2h22v-3h15v10H0z"/><path fill="#827072" d="M0 24h27v2h22v-3h15v2H49v3H27v-2H0z"/>',
    '<path fill="#f5c5ab" d="M0 15h5v-3h11v-2h7v5h7v2H0zM45 17h7v-2h9v1h3v3H45z"/>',
    '<path fill="#684b52" d="M42 0h1v9h-1zM27 1h1v22h-1zM49 0h1v22h-1z"/>',
    '<circle cx="42.5" cy="14" r="5.5" fill="#ffe0a3"/><path fill="#9e695f" d="M42 9h1v2h-1zM2 1h1v1H2zM60 1h1v1h-1z"/>',
  ].join(''), 64, 32),
  palace: tex([
    '<path fill="#45476b" d="M0 0h32v44H0z"/><path fill="#746c91" d="M0 14h32v18H0z"/>',
    '<path fill="#272b4a" d="M0 34h10v-2h12v3h10v9H0z"/><path fill="#9a8299" d="M0 32h10v-2h12v3h10v2H22v-3H10v2H0z"/>',
    '<path fill="#b9a2ae" d="M0 25h3v-3h12v-2h5v3h4v3H0zM22 18h3v-3h7v4H22z"/>',
    '<path fill="#282640" d="M10 0h1v30h-1zM24 0h1v9h-1z"/><circle cx="24.5" cy="13.5" r="4.5" fill="#f4d5c2"/>',
    '<path fill="#907790" d="M24 9h1v2h-1zM2 2h1v1H2zM28 2h1v1h-1z"/>',
  ].join(''), 32, 44),
  garden: tex([
    '<path fill="#6b638e" d="M0 0h48v32H0z"/><path fill="#ad799c" d="M0 11h48v13H0z"/>',
    '<path fill="#42434f" d="M0 25h14v-2h18v2h16v7H0z"/><path fill="#646465" d="M0 25h14v-2h18v2h16v2H32v-2H14v2H0z"/>',
    '<path fill="#dfb2b2" d="M1 19h5v-3h5v-2h8v2h5v3H1zM25 19h5v-3h5v-2h8v2h5v3H25z"/>',
    '<path fill="#4b425f" d="M14 0h1v12h-1zM38 0h1v12h-1zM32 0h1v23h-1z"/>',
    '<circle cx="14.5" cy="11" r="3.5" fill="#f3c79f"/><circle cx="38.5" cy="11" r="3.5" fill="#f3c79f"/><path fill="#96647d" d="M14 8h1v1h-1zM38 8h1v1h-1z"/>',
  ].join(''), 48, 32),
}

const yawByFace: Record<Side, number> = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }

type Mount = {
  id: string
  center: Vec
  face: Side
  height: number
  aperture: [width: number, height: number]
  sky: keyof typeof skies
  trim: string
  mullions?: readonly number[]
}

// The wall stays solid. Put an opaque sky card just proud of the wall, then recess it behind the frame.
export function falseWindow({ id, center, face, height, aperture: [w, h], sky, trim, mullions = [0] }: Mount): Thing {
  const yaw = yawByFace[face], rail = 0.072
  const box = (width: number, height: number, depth: number, x: number, y: number, z: number) =>
    new BoxGeometry(width, height, depth).translate(x, y, z)
  const rails = [
    box(w + 2 * rail, rail, 0.13, 0, (h + rail) / 2, 0.08),
    box(w + 3 * rail, rail + 0.018, 0.22, 0, -(h + rail) / 2, 0.12),
    box(rail, h, 0.13, -(w + rail) / 2, 0, 0.08),
    box(rail, h, 0.13, (w + rail) / 2, 0, 0.08),
    ...mullions.map((u) => box(0.043, h, 0.055, u * w, 0, 0.077)),
  ]
  const frame = mergeGeometries(rails)!
  for (const bar of rails) bar.dispose()
  return {
    id, at: { x: center.x - 0.5, y: center.y - 0.5 }, elevation: height,
    color: trim, solid: false, lines: [],
    model: [
      { geometry: frame.rotateY(yaw), color: trim, position: [0, 0, 0], psx: true },
      { geometry: new PlaneGeometry(w + 0.022, h + 0.022).translate(0, 0, 0.044).rotateY(yaw),
        color: '#655667', image: skies[sky], position: [0, 0, 0], emission: 0.94, psx: true },
    ],
  }
}
