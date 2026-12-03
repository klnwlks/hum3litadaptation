import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, LatheGeometry,
  Matrix4, PlaneGeometry, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../engine/types'
import { ph, tex, type Piece } from './room'

type V3 = [number, number, number]
type Part = { geometry: BufferGeometry; color: string; at: V3; rot?: V3; scale?: V3; emission?: number }

// Props are authored as many small solids, then merged per color so each costs a few draw calls.
function assemble(parts: Part[]): ModelPart[] {
  const groups = new Map<string, { color: string; emission?: number; geometries: BufferGeometry[] }>()
  for (const { geometry, color, at, rot = [0, 0, 0], scale = [1, 1, 1], emission } of parts) {
    const baked = geometry.clone().applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(...scale)))
    const flat = baked.index ? baked.toNonIndexed() : baked
    const key = `${color}|${emission ?? 0}`
    const group = groups.get(key) ?? { color, emission, geometries: [] }
    group.geometries.push(flat)
    groups.set(key, group)
  }
  return [...groups.values()].map(({ color, emission, geometries }) => ({ color, emission, geometry: mergeGeometries(geometries), position: [0, 0, 0] }))
}

// Ellipsoid with radii in tiles.
const blob = (color: string, at: V3, radii: V3, rot?: V3, emission?: number): Part =>
  ({ geometry: new SphereGeometry(1, 10, 7), color, at, scale: radii, rot, emission })
const rod = (color: string, at: V3, top: number, bottom: number, height: number, rot?: V3): Part =>
  ({ geometry: new CylinderGeometry(top, bottom, height, 7), color, at, rot })
const spike = (color: string, at: V3, radius: number, height: number, rot?: V3): Part =>
  ({ geometry: new ConeGeometry(radius, height, 6), color, at, rot })
const slab = (color: string, at: V3, size: V3, rot?: V3): Part =>
  ({ geometry: new BoxGeometry(...size), color, at, rot })

const ring = (color: string, at: V3, radius: number, wire: number, rot?: V3, scale?: V3): Part =>
  ({ geometry: new TorusGeometry(radius, wire, 5, 16), color, at, rot, scale })
const tube = (color: string, points: V3[], radius: number): Part => ({
  geometry: new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 12, radius, 5),
  color, at: [0, 0, 0],
})
const flat: V3 = [-Math.PI / 2, 0, 0]

// Transparent 16px textures keep the palette while adding chips, grime and streaks.
const pitting = tex('<path d="M1 2h2v1H1zM10 1h1v2h-1zM6 5h2v1H6zM13 8h3v2h-3zM2 10h1v2H2zM7 13h3v1H7zM11 15h1v1h-1z" fill="#170e10" opacity=".38"/><path d="M3 3h1v1H3zM8 6h2v1H8zM4 12h2v1H4zM12 10h1v1h-1z" fill="#dfc09b" opacity=".24"/>')
const streaks = tex('<path d="M1 0h1v12H1zM4 3h2v9H4zM9 0h1v9H9zM13 6h1v10h-1z" fill="#211319" opacity=".26"/><path d="M6 0h1v7H6zM14 4h1v5h-1zM10 10h1v6h-1z" fill="#d8a475" opacity=".26"/>')
const weathered = (parts: Part[], image = pitting) => assemble(parts).map((part) => {
  part.geometry.computeVertexNormals()
  return { ...part, image }
})

export const trailMarker: ModelPart[] = [
  ...weathered([
    slab('#514437', [0, 0.3, 0], [0.22, 0.6, 0.7]),
    slab('#766758', [0, 0.58, 0], [0.19, 0.08, 0.66], [0.05, 0, 0]),
    blob('#696050', [0, 0.045, 0], [0.2, 0.08, 0.43]),
  ]),
  ...[-1, 1].map((side): ModelPart => ({
    geometry: new PlaneGeometry(0.65, 0.37), position: [side * 0.112, 0.32, 0],
    rotation: [0, side * Math.PI / 2, 0], color: '#514437',
    image: tex('<rect width="64" height="36" fill="#514437"/><path d="M2 2H62V34H2Z" fill="none" stroke="#947f63"/><text x="32" y="15" fill="#e2c895" font-family="monospace" font-size="12" text-anchor="middle">MOUNT</text><text x="32" y="29" fill="#e2c895" font-family="monospace" font-size="12" text-anchor="middle">TABOR</text><path d="M1 6h9v2H1zM48 3h2v8h-2zM58 24h6v5h-6zM6 28h3v6H6zM26 13h4v1h-4z" fill="#2b211e" opacity=".65"/>', 64, 36),
  })),
]

export const witheredWreath = weathered([
  ...[0, 1, 2].map((i) => ring(i === 1 ? '#756047' : '#4f4130', [0, 0.035 + i * 0.013, 0], 0.29 + i * 0.023, 0.018, [flat[0], 0, i * 0.4], [1, 0.9, 1])),
  ...Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.4
    return blob(i % 3 === 0 ? '#9d8754' : '#655f34', [Math.cos(a) * 0.32, 0.07, Math.sin(a) * 0.29],
      [0.075, 0.019, 0.032], [0, -a + 0.5, 0.2])
  }),
  slab('#804841', [-0.025, 0.05, 0.34], [0.045, 0.02, 0.18], [0, -0.4, 0]),
  slab('#804841', [0.05, 0.05, 0.36], [0.044, 0.02, 0.2], [0, 0.4, 0]),
])

export const oldCage = weathered([
  slab('#493a30', [0, 0.04, 0], [0.78, 0.08, 0.67]),
  slab('#694935', [0, 0.64, 0], [0.77, 0.06, 0.67], [0, 0.04, -0.035]),
  ...[-0.35, 0.35].flatMap((x) => [-0.29, 0.29].map((z) =>
    slab('#593c2c', [x, 0.33, z], [0.05, 0.62, 0.05]))),
  ...[-0.19, 0, 0.19].map((x, i) => rod('#926141', [x, 0.34, -0.28], 0.019, 0.019, 0.58, [0, 0, (i - 1) * 0.1])),
  ...[-0.13, 0.02, 0.16].flatMap((z, i) => [-0.34, 0.34].map((x) =>
    rod('#926141', [x, 0.34, z], 0.018, 0.018, 0.58, [0.09 * (i - 1), 0, 0]))),
  ...[0.12, 0.32, 0.53].map((y) => slab('#805135', [-0.27, y, 0.39], [0.3, 0.035, 0.035], [0, 0.7, 0])),
  rod('#926141', [-0.18, 0.33, 0.47], 0.018, 0.018, 0.44, [0, 0, 0.12]),
  tube('#a18a61', [[0.11, 0.67, -0.13], [0.35, 0.62, -0.14], [0.38, 0.42, -0.03], [0.41, 0.32, 0.17]], 0.012),
  tube('#a18a61', [[0.28, 0.67, -0.21], [0.37, 0.6, -0.07], [0.36, 0.48, 0.12], [0.39, 0.34, 0.06]], 0.012),
], streaks)

export const emptyFrame = weathered([0, 1].flatMap((i) => {
  const color = i ? '#a48455' : '#58402c', width = i ? 0.027 : 0.085, z = i ? -0.438 : -0.475
  return [
    ...[0.13, 1.04].map((y) => slab(color, [0, y, z], [0.86, width, 0.05])),
    ...[-0.4, 0.4].map((x) => slab(color, [x, 0.585, z], [width, 0.94, 0.05])),
  ]
}), streaks)

export const namelessPlaque = weathered([
  slab('#48433b', [0, 0.025, 0], [0.43, 0.05, 0.26]),
  slab('#6a5c48', [0, 0.24, 0], [0.075, 0.44, 0.075]),
  slab('#a08858', [0, 0.47, 0], [0.62, 0.23, 0.055], [-0.22, 0, 0]),
  slab('#746344', [0, 0.477, 0.028], [0.56, 0.17, 0.012], [-0.22, 0, 0]),
])

export const wateringCan = weathered([
  rod('#617f84', [0, 0.15, 0], 0.19, 0.17, 0.28),
  rod('#7b9697', [0, 0.028, 0], 0.18, 0.18, 0.038),
  ring('#809da0', [0, 0.292, 0], 0.105, 0.023, flat),
  rod('#293d41', [0, 0.29, 0], 0.087, 0.087, 0.012),
  tube('#789699', [[-0.15, 0.23, 0], [-0.29, 0.27, 0], [-0.32, 0.15, 0], [-0.16, 0.095, 0]], 0.025),
  rod('#617f84', [0.29, 0.21, 0], 0.024, 0.042, 0.32, [0, 0, -1.05]),
  rod('#809da0', [0.435, 0.295, 0], 0.048, 0.027, 0.04, [0, 0, -1.05]),
], streaks)

export const harvestBasket: ModelPart[] = [
  {
    geometry: new LatheGeometry([[0, 0.02], [0.22, 0.02], [0.31, 0.23], [0.29, 0.23], [0.2, 0.048], [0, 0.048]]
      .map(([x, y]) => new Vector2(x, y)), 16),
    position: [0, 0, 0], color: '#9a7442',
    image: tex('<rect width="32" height="16" fill="#947043"/><path d="M0 4H32M0 12H32M0 8H4M8 8H12M16 8H20M24 8H28M4 0H8M12 0H16M20 0H24M28 0H32" stroke="#59412c" stroke-width="2"/><path d="M1 1h5v8H1zM13 9h5v7h-5zM25 0h3v6h-3z" fill="#2f2b1c" opacity=".45"/>', 32, 16),
  },
  ...weathered([
    ring('#bc965b', [0, 0.23, 0], 0.30, 0.025, flat),
    tube('#bc965b', [[-0.29, 0.23, 0], [-0.2, 0.38, 0], [0, 0.44, 0], [0.2, 0.38, 0], [0.29, 0.23, 0]], 0.022),
  ]),
]

export const seashell = weathered([
  ...Array.from({ length: 7 }, (_, i) => blob(i % 2 ? '#cfad98' : '#e4c9af',
    [(i - 3) * 0.039, 0.041, 0.01], [0.027, 0.037, 0.115 - Math.abs(i - 3) * 0.009], [0, (3 - i) * 0.22, 0])),
  blob('#b98e79', [0, 0.035, 0.075], [0.073, 0.027, 0.049]),
])

// Fauna face +x. Birds are authored at unit size on a twig, then scaled about the perch.
function bird(o: { back: string; belly: string; head: string; beak: string; size: number; extra?: Part[]; tail?: string }): Part[] {
  const perch = 0.28
  const body: Part[] = [
    blob(o.back, [0, 0.0, 0], [0.11, 0.085, 0.07], [0, 0, 0.35]),
    blob(o.belly, [0.015, -0.02, 0], [0.09, 0.065, 0.062], [0, 0, 0.35]),
    blob(o.head, [0.085, 0.09, 0], [0.055, 0.055, 0.05]),
    spike(o.beak, [0.15, 0.08, 0], 0.025, 0.1, [0, 0, -Math.PI / 2]),
    slab(o.tail ?? o.back, [-0.17, -0.04, 0], [0.15, 0.015, 0.05], [0, 0, 0.4]),
    ...(o.extra ?? []),
  ].map((part) => ({
    ...part, at: part.at.map((v, i) => v * o.size + (i === 1 ? perch + 0.07 * o.size : 0)) as V3,
    scale: part.scale?.map((v) => v * o.size) as V3 | undefined,
    geometry: part.scale ? part.geometry : part.geometry.clone().scale(o.size, o.size, o.size),
  }))
  return [rod('#4a3a2a', [0, perch / 2, 0], 0.012, 0.018, perch), rod('#4a3a2a', [0, perch, 0], 0.012, 0.014, 0.34, [0, 0, Math.PI / 2]), ...body]
}

const piece = (parts: Part[], height: number, lines: string): Piece => ({ color: parts[0].color, height, model: assemble(parts), lines: [ph('prince', lines)] })

export const hornbill: Piece = {
  id: 'e_hornbill',
  ...piece(bird({
    back: '#242422', belly: '#2d2d2a', head: '#2a2a28', beak: '#e0ac3c', size: 2.2, tail: '#e6e2cf',
    extra: [blob('#c98a22', [0.12, 0.17, 0], [0.07, 0.04, 0.025])],
  }), 0.9, 'a hornbill on a low branch, asleep with its head under a wing'),
}

export const colasisi: Piece = {
  id: 'e_colasisi',
  ...piece(bird({
    back: '#3e7f3a', belly: '#78a24a', head: '#4d8f3f', beak: '#c9bf8a', size: 1.7,
    extra: [blob('#d03a2c', [0.085, 0.15, 0], [0.058, 0.03, 0.052]), blob('#e6a14f', [0.1, 0.04, 0], [0.03, 0.03, 0.045])],
  }), 0.9, 'a colasisi, small and green, with a red crown'),
}

export const mountainWhiteEye: Piece = {
  id: 'e_trace_birds',
  ...piece(bird({
    back: '#6f7f3c', belly: '#bfc29a', head: '#7c8c46', beak: '#3a3c38', size: 1.7,
    extra: [blob('#f1ead2', [0.11, 0.1, 0.04], [0.022, 0.022, 0.012]), blob('#f1ead2', [0.11, 0.1, -0.04], [0.022, 0.022, 0.012])],
  }), 0.9, 'a mountain white-eye watches him. The birds have gone silent'),
}

// Hovering butterfly, wings in a shallow V.
function butterflyParts(wing: string, hind: string, size: number, y: number): Part[] {
  const s = size
  const parts: Part[] = [rod('#2a221c', [0, y, 0], 0.012 * s, 0.012 * s, 0.1 * s, [0, 0, Math.PI / 2]), blob('#2a221c', [0.06 * s, y, 0], [0.02 * s, 0.02 * s, 0.02 * s])]
  for (const side of [-1, 1]) {
    parts.push(
      slab(wing, [0.015 * s, y + 0.02 * s, side * 0.1 * s], [0.12 * s, 0.006 * s, 0.17 * s], [side * 0.5, 0, 0]),
      slab(hind, [-0.045 * s, y + 0.015 * s, side * 0.085 * s], [0.09 * s, 0.006 * s, 0.12 * s], [side * 0.45, 0, 0]),
    )
  }
  return parts
}
export const butterfly: Piece = {
  id: 'e_butterfly', ...piece(butterflyParts('#d98a3c', '#8f4f2a', 1.6, 0.55), 0.7, 'a butterfly, orange against the dark'),
}
export const birdwing: Piece = {
  id: 'e_birdwing', ...piece(butterflyParts('#1f2528', '#e0b94e', 3, 0.65), 0.9, 'a Philippine birdwing, black above and gold below'),
}

export const deer: Piece = {
  id: 'e_deer',
  ...piece([
    blob('#7a5836', [0, 0.52, 0], [0.34, 0.17, 0.16]),
    blob('#a98a64', [0.02, 0.45, 0], [0.3, 0.1, 0.13]),
    ...[[0.22, 0.09], [0.22, -0.09], [-0.22, 0.09], [-0.22, -0.09]].map(([x, z]): Part => rod('#4f3822', [x, 0.22, z], 0.028, 0.02, 0.44)),
    rod('#7a5836', [0.34, 0.72, 0], 0.05, 0.075, 0.3, [0, 0, -0.55]),
    blob('#7a5836', [0.45, 0.86, 0], [0.11, 0.065, 0.06], [0, 0, -0.2]),
    blob('#2c2018', [0.55, 0.83, 0], [0.04, 0.035, 0.035]),
    spike('#6a4a2c', [0.4, 0.94, 0.06], 0.025, 0.09, [0.4, 0, 0]), spike('#6a4a2c', [0.4, 0.94, -0.06], 0.025, 0.09, [-0.4, 0, 0]),
    ...[1, -1].flatMap((side): Part[] => [
      rod('#c9b48a', [0.38, 1.05, side * 0.07], 0.01, 0.014, 0.22, [side * 0.3, 0, 0.2]),
      rod('#c9b48a', [0.34, 1.16, side * 0.14], 0.008, 0.01, 0.14, [side * 0.7, 0, 0.5]),
      rod('#c9b48a', [0.45, 1.14, side * 0.12], 0.008, 0.01, 0.13, [side * 0.4, 0, -0.5]),
    ]),
    blob('#e6dcc0', [-0.35, 0.58, 0], [0.04, 0.05, 0.03]),
  ], 1.2, 'a deer stands still. It does not run'),
}

export const pig: Piece = {
  id: 'e_pig',
  ...piece([
    blob('#4a3a2e', [0, 0.3, 0], [0.3, 0.2, 0.19]),
    slab('#2c231d', [0, 0.49, 0], [0.5, 0.05, 0.05]),
    blob('#54443a', [0.3, 0.3, 0], [0.15, 0.14, 0.13]),
    rod('#7a6552', [0.45, 0.27, 0], 0.065, 0.07, 0.1, [0, 0, Math.PI / 2]),
    spike('#3a2d24', [0.3, 0.46, 0.09], 0.04, 0.09), spike('#3a2d24', [0.3, 0.46, -0.09], 0.04, 0.09),
    spike('#d8caa8', [0.42, 0.22, 0.07], 0.012, 0.07, [0.4, 0, 0.5]), spike('#d8caa8', [0.42, 0.22, -0.07], 0.012, 0.07, [-0.4, 0, 0.5]),
    ...[[0.17, 0.1], [0.17, -0.1], [-0.17, 0.1], [-0.17, -0.1]].map(([x, z]): Part => rod('#2c231d', [x, 0.1, z], 0.04, 0.034, 0.2)),
    rod('#3a2d24', [-0.32, 0.36, 0], 0.01, 0.02, 0.14, [0, 0, 1.1]),
  ], 0.8, 'a wild pig, rooting at the base of a tree'),
}

export const mushrooms: Piece = {
  id: 'e_mushrooms',
  ...piece([[0, 0, 0.1, 0.13], [0.15, 0.05, 0.07, 0.09], [-0.1, -0.12, 0.06, 0.07], [0.04, 0.14, 0.05, 0.06]].flatMap(([x, z, h, r]): Part[] => [
    rod('#d8ceb4', [x, h * 0.9, z], r * 0.28, r * 0.35, h * 1.8, [0, 0, 0]),
    blob('#c9a266', [x, h * 1.8, z], [r, r * 0.5, r], undefined, 0.5),
  ]), 0.3, 'pale mushrooms, glowing faintly'),
}

export const wildflowers: Piece = {
  id: 'e_wildflowers',
  ...piece([[0, 0, '#b0609e'], [0.12, 0.08, '#e0c25a'], [-0.1, 0.1, '#c9708a'], [0.05, -0.12, '#e0c25a'], [-0.14, -0.06, '#b0609e']].flatMap(([x, z, c], i): Part[] => {
    const h = 0.22 + (i % 3) * 0.06
    return [rod('#3f6a38', [x as number, h / 2, z as number], 0.006, 0.008, h), blob(c as string, [x as number, h + 0.01, z as number], [0.045, 0.03, 0.045])]
  }), 0.4, 'wildflowers'),
}

export const log: Piece = {
  id: 'e_log',
  ...piece([
    rod('#4a3a2a', [0, 0.17, 0], 0.17, 0.19, 1.4, [0, 0, Math.PI / 2]),
    rod('#7a6246', [0.7, 0.17, 0], 0.15, 0.15, 0.02, [0, 0, Math.PI / 2]),
    blob('#4c6a3a', [-0.1, 0.33, 0.02], [0.4, 0.06, 0.12]),
    rod('#4a3a2a', [0.2, 0.33, 0.14], 0.03, 0.045, 0.28, [0.9, 0, 0]),
    spike('#6a4f3a', [-0.55, 0.06, 0.18], 0.06, 0.12, [0, 0, Math.PI / 2]),
  ], 0.4, 'a fallen log, furred with moss'),
}

// Lumpy boulder: an icosahedron with its vertices shoved by a fixed pattern.
function lump(): BufferGeometry {
  const g = new IcosahedronGeometry(1, 1)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + 0.18 * Math.sin(pos.getX(i) * 5.3 + pos.getZ(i) * 3.1) * Math.cos(pos.getY(i) * 4.7)
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}
const stone = lump()
export const rock: Piece = {
  id: 'e_rock',
  ...piece([
    { geometry: stone, color: '#5a5b52', at: [0, 0.2, 0], scale: [0.42, 0.3, 0.34], rot: [0, 0.5, 0] },
    { geometry: stone, color: '#6a6b60', at: [0.4, 0.1, 0.2], scale: [0.2, 0.15, 0.17], rot: [0, 1.7, 0] },
    blob('#4c6a3a', [-0.04, 0.42, 0.02], [0.24, 0.05, 0.2]),
  ], 0.6, 'a mossy boulder'),
}

export const bones: Piece = {
  id: 'e_bones',
  ...piece([
    rod('#cfc8ac', [0, 0.04, 0], 0.014, 0.014, 0.7, [0, 0, Math.PI / 2]),
    ...[-0.22, -0.11, 0, 0.11, 0.22].flatMap((x): Part[] => [1, -1].map((side): Part => ({
      geometry: new TorusGeometry(0.15 - Math.abs(x) * 0.2, 0.011, 4, 8, Math.PI / 2).rotateY(Math.PI / 2),
      color: '#cfc8ac', at: [x, 0.04, 0], rot: [side > 0 ? 0 : Math.PI, 0, 0],
    }))),
    blob('#d8d1b6', [0.45, 0.07, 0.02], [0.085, 0.07, 0.07]),
    slab('#cfc8ac', [0.52, 0.03, 0.02], [0.07, 0.025, 0.05]),
    rod('#cfc8ac', [-0.3, 0.02, 0.28], 0.016, 0.02, 0.35, [0, 0.5, Math.PI / 2]),
  ], 0.2, 'bones, picked clean. Nothing has eaten here in a long time'),
}

// Rotating a finished prop about its center keeps groups from looking stamped.
export function yawed(model: readonly ModelPart[], yaw: number): ModelPart[] {
  return model.map((part) => ({ ...part, rotation: [0, yaw, 0] }))
}
