import { BoxGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Level, Look, Side, Thing, Vec } from '../../engine/types'

// A real morning photo cut into a full-resolution cube and edited to be wrong; see scripts/skybox-textures.py.
export const morningSkybox: NonNullable<Level['skybox']> = [
  '/textures/skybox-morning-px.jpg', '/textures/skybox-morning-nx.jpg', '/textures/skybox-morning-py.jpg',
  '/textures/skybox-morning-ny.jpg', '/textures/skybox-morning-pz.jpg', '/textures/skybox-morning-nz.jpg',
]

const yawByFace: Record<Side, number> = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }

type Opening = {
  id: string
  // First wall tile of the opening; `tiles` runs east for n/s faces, south for e/w faces.
  tile: Vec
  tiles: number
  face: Side
  sill: number
  head: number
  ceiling: number
  wall: Look
  trim: string
  // Faint skylight thrown into the room.
  glow: string
}

// The wall tiles are open (`wall: false`). Wall-textured infill closes them around the aperture, leaving a
// deep reveal; the level's skybox shows through it.
export function falseWindow({ id, tile, tiles, face, sill, head, ceiling, wall, trim, glow }: Opening): Thing[] {
  const yaw = yawByFace[face], across = face === 'n' || face === 's'
  const w = tiles, jamb = 0.16, a = w - 2 * jamb, h = head - sill, rail = 0.07
  const box = (x: number, y: number, z: number, width: number, height: number, depth: number) =>
    new BoxGeometry(width, height, depth).translate(x, y, z)
  const merged = (boxes: BoxGeometry[]) => {
    const geometry = mergeGeometries(boxes)!.rotateY(yaw)
    for (const part of boxes) part.dispose()
    return geometry
  }
  const infill = merged([
    box(0, sill / 2, 0, w, sill, 1),
    box(0, (head + ceiling) / 2, 0, w, ceiling - head, 1),
    box(-(w - jamb) / 2, sill + h / 2, 0, jamb, h, 1),
    box((w - jamb) / 2, sill + h / 2, 0, jamb, h, 1),
  ])
  const mullions = Array.from({ length: tiles * 2 - 1 }, (_, i) => -a / 2 + (a * (i + 1)) / (tiles * 2))
  const frame = merged([
    box(0, head + rail / 2, 0.52, a + 2 * rail, rail, 0.06),
    box(0, sill - rail / 2, 0.55, a + 3 * rail, rail + 0.02, 0.14),
    box(-(a + rail) / 2, sill + h / 2, 0.52, rail, h, 0.06),
    box((a + rail) / 2, sill + h / 2, 0.52, rail, h, 0.06),
    box(0, sill + h * 0.62, 0.51, a, 0.035, 0.035),
    ...mullions.map((x) => box(x, sill + h / 2, 0.51, 0.035, h, 0.035)),
  ])
  const center = across ? { x: tile.x + w / 2, y: tile.y + 0.5 } : { x: tile.x + 0.5, y: tile.y + w / 2 }
  const into = { x: Math.sin(yaw), y: Math.cos(yaw) }
  return [
    {
      id, at: tile, size: across ? { x: w, y: 1 } : { x: 1, y: w },
      color: wall.color, solid: false, lines: [],
      model: [
        { ...wall, geometry: infill, position: [0, 0, 0], grid: true },
        { geometry: frame, color: trim, position: [0, 0, 0], psx: true },
      ],
    },
    {
      id: `${id}_light`, at: { x: center.x + into.x * 0.85 - 0.5, y: center.y + into.y * 0.85 - 0.5 },
      color: glow, solid: false, lines: [], model: [],
      light: { color: glow, intensity: 0.55, radius: 3.2 },
    },
  ]
}
