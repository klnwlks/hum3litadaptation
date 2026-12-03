import type { Level } from '../../engine/types'
import { tex, type Piece } from '../room'
import { yawed } from '../props/scenery'

const frond = '<path d="M16 17l2-14m-2 12 6-4m-5 2-6-4m6 2 6-4m-5 2-5-5m5 3 4-3" fill="none" stroke="#446e38" stroke-width="1.4"/><path d="M16 16l2-13" stroke="#74984e"/>'
export const fernImages = [0, 22, 43].map((offset) => tex([0, 52, 101, 151, 207, 255, 310].map((angle, i) =>
  `<g opacity="${i % 3 === 0 ? 0.75 : 1}" transform="rotate(${angle + offset} 16 16)">${frond}</g>`,
).join(''), 32))
export const treeFern: Piece = {
  color: '#39703b', height: 0.35, lines: [],
  image: fernImages[0],
}

// Life thins as the prince nears the tree: each level draws its own mix, in groups, over open grass.
export type Fauna = { piece: Piece, weight: number, size?: [number, number], group?: number }
export function withFauna(level: Level, mix: Fauna[], density: number): Level {
  const total = mix.reduce((sum, f) => sum + f.weight, 0)
  const things = [...level.things]
  const taken = (x: number, y: number) => things.some((t) => !t.id.startsWith('fern:') && x >= t.at.x - 0.5 && x < t.at.x + (t.size?.x ?? 1) + 0.5 && y >= t.at.y - 0.5 && y < t.at.y + (t.size?.y ?? 1) + 0.5)
  level.map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.') return
    const hash = (x * 131 + y * 71 + x * y * 19) % 1009
    if (hash >= density * 1009 || taken(x, y)) return
    let pick = ((hash * 7) % 97) / 97 * total
    const { piece, size = [0.7, 0.7], group = 1 } = mix.find((f) => (pick -= f.weight) < 0) ?? mix[0]
    const count = 1 + (hash % group)
    for (let i = 0; i < count; i++) {
      const jitter = (hash >> i) % 13
      const at = { x: x + 0.1 + ((hash + i * 5) % 7) * 0.1 + (i > 0 ? (jitter - 6) * 0.1 : 0), y: y + 0.1 + (((hash >> 3) + i * 3) % 7) * 0.1 + (i > 0 ? (6 - jitter) * 0.1 : 0) }
      things.push({ ...piece, model: piece.model && yawed(piece.model, (hash + i * 37) * 0.7), id: `fauna:${x},${y}:${i}`, at, size: { x: size[0], y: size[1] }, solid: false })
    }
  }))
  return { ...level, things }
}
