import { resolve } from '../../engine/level'
import type { Level, Thing } from '../../engine/types'
import { photo } from '../room'
import { fernImages, treeFern } from './wildlife'

export const bark = { shape: 'trunk', color: '#584434', image: photo('trunk') } as const

export function foliage(id: string, x: number, y: number, width: number, elevation: number, height: number, image = 'forest-crown'): Thing {
  return {
    id, at: { x: x - width / 2, y: y - width / 2 }, size: { x: width, y: width },
    elevation, height, image: photo(image), imageTop: photo(image === 'forest-crown' || image === 'forest-distant' ? 'forest-top' : image),
    color: '#39432a', solid: false, lines: [],
  }
}

// Keep the original collision boundary; replace its wall with layered trees outside the path.
export function woodland(level: Level, edge = '^'): Level {
  const { map } = level
  const things = [...level.things]
  const overhead = level.view === 'top'
  const ground = photo(overhead ? 'woodland-floor' : 'leaf-litter')
  for (let y = 0; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      const ch = map[y][x]
      if (ch !== edge && !(overhead && ch === '.')) continue
      const hash = (x * 73 + y * 193 + x * y * 31) % 101
      if (ch !== edge) {
        const neighbors = [map[y][x - 1], map[y][x + 1], map[y - 1]?.[x], map[y + 1]?.[x]]
        const trail = neighbors.includes(':')
        if (hash >= (trail ? 60 : 42)) continue
        if (!trail && !(
          (neighbors[0] === '.' && map[y][x - 2] === ':') || (neighbors[1] === '.' && map[y][x + 2] === ':') ||
          (neighbors[2] === '.' && map[y - 2]?.[x] === ':') || (neighbors[3] === '.' && map[y + 2]?.[x] === ':')
        )) continue
        if (level.things.some((t) => x >= t.at.x && x < t.at.x + (t.size?.x ?? 1) && y >= t.at.y && y < t.at.y + (t.size?.y ?? 1))) continue
        const width = 0.74 + (hash % 9) * 0.08
        const cx = x + 0.17 + (hash % 11) * 0.065
        const cy = y + 0.16 + ((hash * 13) % 11) * 0.065
        things.push({
          ...treeFern, id: `fern:${x},${y}`, at: { x: cx - width / 2, y: cy - width / 2 },
          size: { x: width, y: width }, image: fernImages[hash % fernImages.length], solid: false,
        })
        continue
      }
      const near = [map[y - 1]?.[x], map[y + 1]?.[x], map[y][x - 1], map[y][x + 1]].some((ch) => ch && ch !== edge && !level.tiles[ch].solid)
      if (overhead) {
        if (hash >= (near ? 61 : 62)) continue
        // The map controls the terrain boundary, not the shape of the canopy.
        const sway = (x * 37 + y * 71 + x * y * 17) % 97
        const cx = x + 0.1 + (hash % 11) * 0.08
        const cy = y + 0.12 + (sway % 11) * 0.075
        const width = near ? 1.65 + (sway % 13) * 0.1 : 2.4 + (sway % 17) * 0.11
        const image = sway % 3 === 0 ? 'woodland-crown-light' : 'woodland-crown-dark'
        things.push(foliage(`woods:${x},${y}`, cx, cy, width, 0.6, 0.55 + sway * 0.016 + hash * 0.00013, image))
        continue
      }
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
  return {
    ...level,
    things,
    tiles: {
      ...level.tiles,
      [edge]: { color: overhead ? '#1b2b1b' : '#26281c', image: ground, solid: true, wall: false },
      ...(overhead && { '.': { ...level.tiles['.'], color: '#30522b', image: photo('tabor-grass') } }),
    },
    lighting: overhead ? (s) => {
      const lighting = resolve(level.lighting ?? {}, s)
      return { ...lighting, ambient: 0.22, player: lighting.player && { ...lighting.player, color: '#e3eed4' } }
    } : level.lighting,
  }
}
