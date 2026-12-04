import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../../engine/types'
import { tex } from '../room'

// The boys' bedroom furniture. Each faces +z at yaw 0 and stands on its base, unless noted.
type V3 = [number, number, number]

const grain = tex('<path fill="#2e1d15" opacity=".55" d="M0 2h11v1H0zM5 6h11v1H5zM0 10h7v1H0zM9 13h7v1H9z"/><path fill="#c29a6c" opacity=".4" d="M0 0h16v1H0zM2 4h6v1H2zM8 9h8v1H8zM1 15h9v1H1z"/>')
const paint = tex('<path fill="#2a201a" opacity=".35" d="M0 0h3v2H1v3H0zM12 6h4v3h-2v2h-2zM4 12h4v2H4z"/><path fill="#f4eadc" opacity=".3" d="M5 2h6v1H5zM1 9h5v1H1zM10 14h5v1h-5z"/>')
// Border, band and field painted in one texture: stacked layers z-fight.
const weave = tex('<rect width="24" height="20" fill="#6e2f26"/><path fill="#b88a52" d="M2 2h20v16H2z"/><path fill="#5a2620" d="M4 4h16v12H4z"/><path fill="#2a140f" opacity=".35" d="M4 7h16v1H4zM4 12h16v1H4zM9 4h1v12H9zM15 4h1v12h-1z"/><path fill="#e4c38e" opacity=".5" d="M11 9h2v2h-2zM6 6h1v1H6zM17 13h1v1h-1z"/>', 24, 20)
const cloth = tex('<path fill="#1e1714" opacity=".4" d="M0 0h2v16H0zM6 0h1v16H6zM11 0h2v16h-2z"/><path fill="#e8d3b4" opacity=".3" d="M3 0h1v16H3zM9 0h1v16H9zM14 0h1v16h-1z"/>')
const hills = tex('<rect width="16" height="16" fill="#8ea0aa"/><path fill="#6f8a58" d="M0 10l4-3 4 3 3-2 5 3v5H0z"/><path fill="#4d6640" d="M0 13l6-2 5 2 5-1v4H0z"/><path fill="#ead9a4" d="M11 3h3v3h-3z"/>')
const portrait = tex('<rect width="16" height="16" fill="#4a3d36"/><path fill="#caa486" d="M6 3h4v1h1v5h-1v1H6V9H5V4h1z"/><path fill="#2a1f1b" d="M5 2h6v2H5zM2 16l2-4 4-1 4 1 2 4z"/>')

const box = (at: V3, size: V3, [rx, ry, rz]: V3 = [0, 0, 0]) =>
  new BoxGeometry(...size).rotateX(rx).rotateY(ry).rotateZ(rz).translate(...at)
const post = (at: V3, radius: number, height: number) => new CylinderGeometry(radius, radius, height, 6).translate(...at)

function part(color: string, image: string | undefined, geos: BufferGeometry[]): ModelPart {
  const geometry = mergeGeometries(geos)!
  for (const geo of geos) geo.dispose()
  return { geometry, position: [0, 0, 0], color, image, psx: true }
}

const knobs = (points: V3[]) => points.map((at) => new SphereGeometry(0.022, 6, 4).translate(...at))

// Two doors, 1.7 wide: it fills a 1 by 2 footprint turned side-on.
export const wardrobe = [
  part('#5e3f2c', grain, [
    box([0, 0.86, -0.02], [1.7, 1.56, 0.52]),
    box([0, 0.05, 0], [1.76, 0.1, 0.58]),
    box([0, 1.68, 0], [1.82, 0.08, 0.62]),
  ]),
  part('#7a5439', grain, [-0.43, 0.43].flatMap((x) => [
    box([x, 0.88, 0.255], [0.82, 1.44, 0.03]),
  ])),
  part('#4a3122', grain, [-0.43, 0.43].flatMap((x) => [
    box([x, 1.2, 0.275], [0.6, 0.6, 0.012]),
    box([x, 0.5, 0.275], [0.6, 0.5, 0.012]),
  ])),
  part('#b08d52', undefined, knobs([[-0.06, 0.92, 0.29], [0.06, 0.92, 0.29]])),
]

// Chest of drawers with a jug and basin on top.
export const dresser = [
  part('#6b4a33', grain, [
    box([0, 0.42, -0.02], [0.9, 0.78, 0.46]),
    box([0, 0.83, 0], [0.96, 0.05, 0.52]),
    ...[-0.4, 0.4].map((x) => box([x, 0.03, 0.18], [0.06, 0.06, 0.06])),
  ]),
  part('#87603f', grain, [0.17, 0.41, 0.65].map((y) => box([0, y, 0.215], [0.8, 0.2, 0.03]))),
  part('#b08d52', undefined, knobs([0.17, 0.41, 0.65].flatMap((y): V3[] => [[-0.22, y, 0.24], [0.22, y, 0.24]]))),
  part('#d9d2c2', paint, [
    new CylinderGeometry(0.17, 0.11, 0.07, 10).translate(-0.18, 0.89, 0.02),
    new CylinderGeometry(0.05, 0.08, 0.2, 8).translate(-0.18, 0.96, 0.02),
  ]),
]

const BOOK_COLORS = ['#6c2f2a', '#2f4a5a', '#5a5a2f']

// Open shelves of schoolbooks; 0.9 wide, 0.32 deep.
export const bookshelf = [
  part('#674530', grain, [
    ...[-0.43, 0.43].map((x) => box([x, 0.75, 0], [0.04, 1.5, 0.32])),
    box([0, 0.75, -0.15], [0.86, 1.5, 0.02]),
    ...[0.03, 0.4, 0.78, 1.16, 1.5].map((y) => box([0, y, 0], [0.86, 0.04, 0.32])),
  ]),
  ...BOOK_COLORS.map((color, c) => part(color, paint, [0.05, 0.42, 0.8].flatMap((y, shelf) =>
    Array.from({ length: 6 }, (_, i) => {
      const x = -0.38 + i * 0.13 + c * 0.04
      const h = 0.22 + ((i * 7 + shelf * 3 + c) % 5) * 0.025
      return (i + shelf + c) % 3 === 0 ? [] : [box([x, y + h / 2, 0.01], [0.035, h, 0.22])]
    }).flat()))),
]

// Its back toward -z: a sitter faces +z.
export const chair = [
  part('#6b4a33', grain, [
    box([0, 0.44, 0], [0.44, 0.04, 0.42]),
    ...[-0.19, 0.19].flatMap((x) => [0.18, -0.18].map((z) => post([x, 0.21, z], 0.022, 0.42))),
    ...[-0.19, 0.19].map((x) => post([x, 0.68, -0.18], 0.022, 0.48)),
  ]),
  part('#87603f', grain, [0.62, 0.8].map((y) => box([0, y, -0.18], [0.38, 0.07, 0.025]))),
]

export const toyChest = [
  part('#7d5a3c', grain, [
    box([0, 0.2, 0], [0.84, 0.38, 0.46]),
    box([0, 0.41, 0], [0.88, 0.05, 0.5]),
  ]),
  part('#3f3a34', undefined, [
    ...[-0.3, 0.3].map((x) => box([x, 0.22, 0], [0.04, 0.42, 0.48])),
    box([0, 0.33, 0.235], [0.1, 0.08, 0.02]),
  ]),
  // A doll's arm and a ball over the rim.
  part('#d9b89a', undefined, [box([0.2, 0.45, 0.2], [0.05, 0.05, 0.2], [0.4, 0, 0])]),
  part('#a33c2f', paint, [new SphereGeometry(0.08, 8, 6).translate(-0.54, 0.08, 0.2)]),
]

// Flat, 2.4 by 2; for a 3 by 3 footprint. One slab, thick enough that the floor never shows through.
export const rug = [part('#ffffff', weave, [box([0, 0.012, 0], [2.4, 0.024, 2])])]

// Head toward +z.
export const rockingHorse = [
  part('#5c3a28', grain, [-0.13, 0.13].map((x) =>
    new TorusGeometry(0.7, 0.022, 4, 12, 1.1).rotateZ(-Math.PI / 2 - 0.55).rotateY(Math.PI / 2).translate(x, 0.72, 0))),
  part('#e2d8c4', paint, [
    box([0, 0.46, 0], [0.18, 0.18, 0.46]),
    box([0, 0.6, 0.24], [0.12, 0.24, 0.1], [-0.5, 0, 0]),
    box([0, 0.7, 0.34], [0.1, 0.11, 0.2], [0.3, 0, 0]),
    ...[-0.07, 0.07].flatMap((x) => [-0.17, 0.17].map((z) => box([x + Math.sign(x) * 0.03, 0.25, z * 1.15], [0.045, 0.36, 0.045], [-z * 0.6, 0, -x * 2]))),
  ]),
  part('#2a1d16', undefined, [box([0, 0.72, 0.2], [0.04, 0.2, 0.12], [-0.4, 0, 0]), box([0, 0.48, -0.27], [0.04, 0.2, 0.06], [0.6, 0, 0])]),
  part('#8a2c24', paint, [box([0, 0.56, -0.02], [0.2, 0.03, 0.2])]),
]

// Centered on its middle so it can tilt on its nail; hang it with a push to the wall.
function framed(picture: string, w: number, h: number) {
  return [
    part('#5b3d28', grain, [
      ...[-1, 1].map((s) => box([0, s * (h / 2 + 0.025), 0], [w + 0.1, 0.05, 0.035])),
      ...[-1, 1].map((s) => box([s * (w / 2 + 0.025), 0, 0], [0.05, h, 0.035])),
    ]),
    part('#ffffff', picture, [box([0, 0, -0.004], [w, h, 0.02])]),
  ]
}
export const landscape = framed(hills, 0.5, 0.36)
export const mothersPortrait = framed(portrait, 0.3, 0.4)

// Gathered curtains each side of a three-tile window, on a rod across it; drop 1.6.
export const curtains = [
  part('#4c3a2c', undefined, [box([0, 1.82, 0], [3.4, 0.03, 0.03]), ...[-1.72, 1.72].map((x) => box([x, 1.82, 0], [0.06, 0.06, 0.06]))]),
  part('#8a5a4a', cloth, [-1, 1].flatMap((side) => Array.from({ length: 4 }, (_, i) =>
    box([side * (1.47 + i * 0.06), 1.02, (i % 2) * 0.03], [0.07, 1.6, 0.025], [0, 0, side * 0.02 * i])))),
]

// A shirt dropped on the floor.
export const shirt = [
  part('#d4cbb6', cloth, [
    box([0, 0.02, 0], [0.34, 0.03, 0.4], [0, 0.2, 0]),
    box([0.24, 0.015, 0.1], [0.22, 0.025, 0.1], [0, -0.5, 0]),
    box([-0.2, 0.015, -0.12], [0.24, 0.025, 0.1], [0, 0.9, 0]),
    box([0.03, 0.04, -0.04], [0.2, 0.03, 0.14], [0, 0.4, 0.1]),
  ]),
]
