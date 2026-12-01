import type { Level } from '../engine/types'
import { ph, tex, type Piece } from './room'

const frond = '<path d="M16 17l2-14m-2 12 6-4m-5 2-6-4m6 2 6-4m-5 2-5-5m5 3 4-3" fill="none" stroke="#446e38" stroke-width="1.4"/><path d="M16 16l2-13" stroke="#74984e"/>'
export const fernImages = [0, 22, 43].map((offset) => tex([0, 52, 101, 151, 207, 255, 310].map((angle, i) =>
  `<g opacity="${i % 3 === 0 ? 0.75 : 1}" transform="rotate(${angle + offset} 16 16)">${frond}</g>`,
).join(''), 32))
export const treeFern: Piece = {
  color: '#39703b', height: 0.35, lines: [],
  image: fernImages[0],
}

export const colasisi: Piece = {
  id: 'e_colasisi', color: '#609749', height: 0.95,
  image: tex(`<path d="M2 24l28-6v3L2 27z" fill="#594832"/>
    <path d="M8 22l7-10 6 3-1 6-8 3-4 4z" fill="#1f5033"/>
    <path d="M10 22l5-9 9 2-3 7-5 2z" fill="#528a3b"/>
    <path d="M13 20l3-6 5 2-3 5z" fill="#85a74c"/>
    <path d="M19 8l5-1 4 4-1 5-6 1-3-4z" fill="#79a34c"/>
    <path d="M19 8l5-1 3 3-6 2z" fill="#cf4b35"/>
    <path d="M27 11l4 1-3 4-2-2z" fill="#e6a14f"/><rect x="24" y="11" width="2" height="2" fill="#241f25"/>`, 32),
  lines: [ph('prince', 'a colasisi, small and green, with a red crown')],
}

const birdwingFrame = (fold: number) => tex(`<g transform="translate(16 16) scale(${fold} 1) translate(-16 -16)">
    <path d="M15 15L2 7l2 10 7 3-4 4 5 3 4-7 4 7 5-3-4-4 7-3 2-10-13 8z" fill="#23292c"/>
    <path d="M15 17l-7 6 4 2 4-6 4 6 4-2-7-6z" fill="#e0b94e"/>
    <path d="M12 17L4 10m16 7l8-7" stroke="#758078"/></g>
    <path d="M16 12v9m0-9l-2-2m2 2l2-2" stroke="#343832"/>`, 32)
export const birdwing: Piece = {
  id: 'e_birdwing', color: '#d2b35b', height: 0.7, fps: 6, image: [birdwingFrame(1), birdwingFrame(0.72), birdwingFrame(0.32), birdwingFrame(0.72)],
  lines: [ph('prince', 'a Philippine birdwing, black above and gold below')],
}

export const mountainWhiteEye: Piece = {
  id: 'e_trace_birds', color: '#889550', height: 0.9,
  image: tex(`<path d="M2 25l26-8 2 3-27 8z" fill="#5d4e36"/>
    <path d="M5 25l7-10 8-4 4 6-7 6-8 1z" fill="#58713b"/>
    <path d="M13 17l4-4 6 2-3 6-6 1z" fill="#a5a77e"/>
    <path d="M19 9l6-1 3 4-3 5-6-2-2-3z" fill="#8b9b51"/>
    <path d="M21 10h4v4h-4z" fill="#ede6ce"/><rect x="22" y="11" width="2" height="2" fill="#29292a"/>
    <path d="M27 11l4 1-4 2z" fill="#3c4140"/>`, 32),
  lines: [ph('prince', 'a mountain white-eye watches him. The birds have gone silent')],
}

// Life thins as the prince nears the tree: each level scatters its own mix over open grass, deterministically.
export type Fauna = { piece: Piece, weight: number }
export function withFauna(level: Level, mix: Fauna[], density: number): Level {
  const total = mix.reduce((sum, f) => sum + f.weight, 0)
  const things = [...level.things]
  const taken = (x: number, y: number) => things.some((t) => !t.id.startsWith('fern:') && x >= t.at.x - 0.5 && x < t.at.x + (t.size?.x ?? 1) + 0.5 && y >= t.at.y - 0.5 && y < t.at.y + (t.size?.y ?? 1) + 0.5)
  level.map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.') return
    const hash = (x * 131 + y * 71 + x * y * 19) % 1009
    if (hash >= density * 1009 || taken(x, y)) return
    let pick = ((hash * 7) % 97) / 97 * total
    const { piece } = mix.find((f) => (pick -= f.weight) < 0) ?? mix[0]
    const size = 0.6 + (hash % 5) * 0.05
    things.push({
      ...piece, id: `fauna:${x},${y}`, at: { x: x + 0.2 + (hash % 7) * 0.08, y: y + 0.2 + ((hash >> 3) % 7) * 0.08 },
      size: { x: size, y: size }, solid: false,
    })
  }))
  return { ...level, things }
}
