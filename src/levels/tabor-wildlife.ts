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

const butterflyFrame = (fold: number) => tex(`<g transform="translate(16 16) scale(${fold} 1) translate(-16 -16)"><path d="M16 15L6 7 4 16l9 3zM16 15l10-8 2 9-9 3z" fill="#d98a3c"/><path d="M15 19l-7 6 6 1zM17 19l7 6-6 1z" fill="#8f4f2a"/></g><path d="M16 11v12" stroke="#2a221c" stroke-width="2"/>`, 32)
export const butterfly: Piece = {
  id: 'e_butterfly', color: '#d98a3c', height: 0.6, fps: 5, image: [butterflyFrame(1), butterflyFrame(0.5), butterflyFrame(0.2), butterflyFrame(0.5)],
  lines: [ph('prince', 'a butterfly, orange against the dark')],
}

export const deer: Piece = {
  id: 'e_deer', color: '#7a5a3a', height: 1.1,
  image: tex(`<path d="M7 14h16l2 4v7h-3v-5H11v5H8z" fill="#6e4f33"/><path d="M22 14l4-6 3 2-2 7h-4z" fill="#7d5a3a"/>
    <path d="M25 8l-2-6m2 6l3-5m-1 6l3-3" stroke="#c9b48a" stroke-width="1.4" fill="none"/><path d="M9 15h12v3H9z" fill="#8a6a46"/>
    <rect x="26" y="9" width="2" height="2" fill="#1c1812"/>`, 32),
  lines: [ph('prince', 'a deer stands still. It does not run')],
}

export const pig: Piece = {
  id: 'e_pig', color: '#4a3c30', height: 0.8,
  image: tex(`<path d="M5 15h19l3 4v6h-3v-4H12v4H9v-4H6z" fill="#42352b"/><path d="M22 14l6 3 2 4-5 2z" fill="#54443a"/>
    <path d="M26 20l4 1v2h-4z" fill="#7a6552"/><path d="M5 15l3-3h12l4 3z" fill="#2c231d"/><rect x="25" y="17" width="2" height="2" fill="#d8caa8"/>`, 32),
  lines: [ph('prince', 'a wild pig, rooting at the base of a tree')],
}

export const hornbill: Piece = {
  id: 'e_hornbill', color: '#2a2a28', height: 0.9,
  image: tex(`<path d="M6 18l12-8 6 2 2 8-8 6-8 1z" fill="#2b2b2a"/><path d="M6 18l-4 8 8-4z" fill="#d6d2c0"/>
    <path d="M22 11l8 1-2 4-6-1z" fill="#d9a43a"/><path d="M22 11l3-3 3 4z" fill="#b97a24"/><rect x="21" y="12" width="2" height="2" fill="#f0e8d0"/>
    <path d="M14 26v4m4-4v4" stroke="#4a4036" stroke-width="2"/>`, 32),
  lines: [ph('prince', 'a hornbill on a low branch, asleep with its head under a wing')],
}

export const mushrooms: Piece = {
  id: 'e_mushrooms', color: '#b8a888', height: 0.3,
  image: tex(`<path d="M8 20h4v6H8zm12-4h3v10h-3z" fill="#d8ceb4"/><path d="M4 21l4-6 6 0 3 6zm12-4l4-5 6 1 2 4z" fill="#c9a266"/><path d="M6 19h2v2H6zm14-4h2v2h-2z" fill="#f1e6c8"/>`, 32),
  lines: [ph('prince', 'pale mushrooms, glowing faintly')],
}

export const wildflowers: Piece = {
  id: 'e_wildflowers', color: '#9a5a8a', height: 0.35,
  image: tex(`<path d="M6 28l2-10m10 10l-2-14m10 14l-1-8" stroke="#3f6a38" stroke-width="1.5"/><circle cx="8" cy="16" r="3" fill="#b0609e"/><circle cx="16" cy="12" r="3" fill="#e0c25a"/><circle cx="27" cy="18" r="3" fill="#c9708a"/>`, 32),
  lines: [ph('prince', 'wildflowers')],
}

export const log: Piece = {
  id: 'e_log', color: '#3d2f22', height: 0.4,
  image: tex(`<path d="M1 12h26l4 4-4 8H1z" fill="#4a3a2a"/><path d="M1 12h26l4 4H1z" fill="#5d4a36"/><ellipse cx="28" cy="18" rx="3" ry="5" fill="#7a6246"/><path d="M5 14h14m-12 6h16" stroke="#33291d"/><path d="M4 12h10l-2 3z" fill="#4c6a3a"/>`, 32),
  lines: [ph('prince', 'a fallen log, furred with moss')],
}

export const rock: Piece = {
  id: 'e_rock', color: '#55564e', height: 0.55,
  image: tex(`<path d="M3 26l3-10 8-6 9 2 6 8 1 6z" fill="#5a5b52"/><path d="M6 16l8-6 9 2-4 5z" fill="#74756a"/><path d="M5 22l4-4 3 8z" fill="#3b3c36"/><path d="M14 10l4-1 2 3-4 1z" fill="#4c6a3a"/>`, 32),
  lines: [ph('prince', 'a mossy boulder')],
}

export const bones: Piece = {
  id: 'e_bones', color: '#c9c2a6', height: 0.15,
  image: tex(`<path d="M4 22l22-8m-20 2l20 8" stroke="#cfc8ac" stroke-width="2"/><circle cx="4" cy="22" r="2" fill="#cfc8ac"/><circle cx="27" cy="13" r="2" fill="#cfc8ac"/><circle cx="6" cy="15" r="2" fill="#cfc8ac"/><circle cx="26" cy="23" r="2" fill="#cfc8ac"/>`, 32),
  lines: [ph('prince', 'bones, picked clean. Nothing has eaten here in a long time')],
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
      things.push({ ...piece, id: `fauna:${x},${y}:${i}`, at, size: { x: size[0], y: size[1] }, solid: false })
    }
  }))
  return { ...level, things }
}
