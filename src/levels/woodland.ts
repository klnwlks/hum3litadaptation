import type { Level, Thing } from '../engine/types'
import { photo } from './room'

export const bark = { shape: 'trunk', color: '#584434', image: photo('trunk') } as const

export function foliage(id: string, x: number, y: number, width: number, elevation: number, height: number, image = 'forest-crown'): Thing {
  return {
    id, at: { x: x - width / 2, y: y - width / 2 }, size: { x: width, y: width },
    elevation, height, image: photo(image), imageTop: photo(image === 'forest-crown' || image === 'forest-distant' ? 'forest-top' : image),
    color: '#39432a', solid: false, lines: [],
  }
}

const treeHash = (x: number, y: number) => (x * 73 + y * 193 + x * y * 31) % 101

// Match the camera: ground tiles for the map view, layered scenery in first person.
export function woodland(level: Level, edge = '^'): Level {
  const { map } = level
  if (level.view === 'top') {
    const variants = '123'
    const tiles = { ...level.tiles }
    for (const variant of variants) {
      tiles[variant] = { color: '#343b27', image: photo(`forest-floor-${variant}`), solid: true, wall: false }
    }
    return {
      ...level,
      tiles,
      map: map.map((row, y) =>
        [...row].map((ch, x) => (ch === edge ? variants[treeHash(x, y) % variants.length] : ch)).join(''),
      ),
    }
  }
  const things = [...level.things]
  const ground = photo('leaf-litter')
  for (let y = 0; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      if (map[y][x] !== edge) continue
      const near = [map[y - 1]?.[x], map[y + 1]?.[x], map[y][x - 1], map[y][x + 1]].some((ch) => ch && ch !== edge && !level.tiles[ch].solid)
      const hash = treeHash(x, y)
      if (hash % (near ? 2 : 3) !== 0) continue
      const id = `woods:${x},${y}`
      const cx = x + 0.32 + (hash % 5) * 0.09
      const cy = y + 0.34 + (hash % 7) * 0.05
      if (edge === '#') {
        // The orchard's boundary is a single tile deep. Set the silhouette row behind it.
        const dx = x === 0 ? -1.6 : x === map[y].length - 1 ? 1.6 : 0
        const dy = y === 0 ? -1.6 : y === map.length - 1 ? 1.6 : 0
        things.push(foliage(`${id}:far`, cx + dx, cy + dy, 3.5, 0, 5, 'forest-distant'))
      }
      if (near) {
        const height = 3.4 + (hash % 4) * 0.45
        things.push(
          { ...bark, id, at: { x: cx - 0.33, y: cy - 0.33 }, size: { x: 0.66, y: 0.66 }, height, solid: false, lines: [] },
          foliage(`${id}:crown`, cx, cy, 2.5 + (hash % 3) * 0.25, height - 1.7, 2.1),
        )
      } else {
        things.push(foliage(id, cx, cy, 2.6 + (hash % 3) * 0.4, 0, 4.3 + (hash % 4) * 0.45, 'forest-distant'))
      }
    }
  }
  return { ...level, things, tiles: { ...level.tiles, [edge]: { color: '#26281c', image: ground, solid: true, wall: false } } }
}
