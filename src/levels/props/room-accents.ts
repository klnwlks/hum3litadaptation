import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry,
  Shape, ShapeGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../../engine/types'
import { tex } from '../room'

type V3 = [number, number, number]
type Outline = [number, number][]

function finish(color: string, image: string | undefined, emission: number, ...pieces: BufferGeometry[]): ModelPart {
  return {
    color, image, emission, psx: true, position: [0, 0, 0],
    geometry: pieces.length === 1 ? pieces[0] : mergeGeometries(pieces.map((p) => p.index ? p.toNonIndexed() : p)),
  }
}

function box(at: V3, size: V3, tilt = 0) {
  return new BoxGeometry(...size).rotateZ(tilt).translate(...at)
}

function turned(at: V3, top: number, bottom: number, height: number) {
  return new CylinderGeometry(top, bottom, height, 7).translate(...at)
}

function timber(from: V3, to: V3, width: number, depth: number) {
  const [x, y, z] = to.map((v, i) => v - from[i])
  return new BoxGeometry(width, Math.hypot(x, y, z), depth)
    .rotateX(Math.atan2(z, Math.hypot(x, y))).rotateZ(-Math.atan2(x, y))
    .translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2)
}

function cord(points: V3[], radius: number) {
  return new TubeGeometry(new CatmullRomCurve3(points.map((point) => new Vector3(...point))), points.length + 2, radius, 5, false)
}

const outline = (points: Outline) => new Shape(points.map(([x, y]) => new Vector2(x, y)))
const board = (points: Outline, depth: number) => new ExtrudeGeometry(outline(points), { depth, bevelEnabled: false })

const wood = tex('<path fill="#36231c" opacity=".58" d="M0 2h11v1H0zM5 5h11v2h-3V6H5zM0 9h6v1H0zM8 11h8v1H8zM0 14h9v1H0z"/><path fill="#b18a60" opacity=".56" d="M0 0h16v1H0zM2 4h6v1H2zM0 11h4v1H0zM5 13h11v1H5z"/>')
const tarnish = tex('<path fill="#355345" opacity=".83" d="M0 0h6v2H3v3H0zM13 2h3v9h-2V6h-4V4h3zM2 10h5v2h4v4H4v-2H2z"/><path fill="#d1b481" opacity=".63" d="M6 1h5v1H6zM5 6h6v2H5zM12 13h3v1h-3z"/>')
const fabric = tex('<path fill="#512124" opacity=".56" d="M0 0h2v16H0zM6 2h2v8H6zM11 0h2v16h-2z"/><path fill="#deb387" opacity=".32" d="M3 0h1v16H3zM9 0h1v16H9zM14 0h1v16h-1z"/>')
const paper = tex('<path fill="#a88858" opacity=".7" d="M0 0h16v1H0zM0 1h1v8H0zM15 6h1v10h-4v-1h3zM0 14h5v2H0z"/><path fill="#f7e6b4" opacity=".68" d="M2 3h5v2H2zM10 11h4v2h-4z"/>')

function foldedLetter(x: number, y: number, z: number, yaw: number, royal: boolean): ModelPart[] {
  const place = (geometry: BufferGeometry) => geometry.rotateY(yaw).translate(x, y, z)
  const flap: Outline = [[-0.178, 0.102], [0.178, 0.102], [0.035, -0.017], [-0.019, -0.027]]
  return [
    finish('#b49b70', paper, 0.17, place(box([0, 0.012, 0], [0.37, 0.024, 0.24]))),
    finish('#e4cea0', paper, 0.22, place(board(flap, 0.013).rotateX(-Math.PI / 2).translate(0, 0.024, 0))),
    finish(royal ? '#68333c' : '#a63c34', undefined, 0.27, place(turned([0.008, 0.04, 0.02], 0.039, 0.045, 0.014))),
    finish('#db8b68', undefined, 0.24, place(turned([0.008, 0.048, 0.02], 0.017, 0.021, 0.006))),
  ]
}

export const fathersDesk = [
  finish('#77513a', wood, 0.19,
    box([0, 0.662, 0], [0.92, 0.077, 0.62]), box([0, 0.516, -0.211], [0.75, 0.22, 0.095]),
    ...[-1, 1].flatMap((side) => [
      box([side * 0.363, 0.55, 0], [0.08, 0.17, 0.47]),
      ...[-0.222, 0.222].map((z) => timber([side * 0.372, 0, z * 1.09], [side * 0.345, 0.627, z], 0.068, 0.072)),
    ])),
  finish('#9a704b', wood, 0.2,
    box([0, 0.607, 0], [0.866, 0.042, 0.56]),
    ...[-0.193, 0.193].map((x) => box([x, 0.53, 0.238], [0.36, 0.109, 0.044]))),
  finish('#b69355', tarnish, 0.24, ...[-0.193, 0.193].map((x) =>
    turned([0, 0, 0], 0.022, 0.029, 0.033).rotateX(Math.PI / 2).translate(x, 0.53, 0.273))),
  ...foldedLetter(0.07, 0.701, 0.037, -0.22, false),
]

export const kingsOrder = foldedLetter(0, 0, 0.05, 0.32, true)

export const velvetBarrier = [
  finish('#b5975a', tarnish, 0.22, ...[-0.35, 0.35].flatMap((x) => [
    turned([x, 0.034, 0], 0.094, 0.117, 0.068), turned([x, 0.087, 0], 0.052, 0.081, 0.04),
    turned([x, 0.354, 0], 0.028, 0.039, 0.505), turned([x, 0.6, 0], 0.052, 0.048, 0.045),
    new IcosahedronGeometry(0.057, 0).translate(x, 0.663, 0),
  ])),
  finish('#ac3146', fabric, 0.25, cord([[-0.314, 0.59, 0], [-0.18, 0.472, 0.004], [-0.006, 0.438, 0.014],
    [0.168, 0.47, -0.008], [0.314, 0.59, 0]], 0.033)),
].map((part) => ({ ...part, geometry: part.geometry.rotateY(-0.82) }))

export const looseRope = [
  finish('#b39763', fabric, 0.22, cord([[-0.39, 0.038, -0.15], [-0.27, 0.04, -0.02], [-0.14, 0.08, 0.17],
    [0.11, 0.052, 0.204], [0.27, 0.045, 0.094], [0.23, 0.043, -0.13], [0.04, 0.037, -0.189],
    [-0.105, 0.035, -0.098], [-0.126, 0.038, 0.044], [0.035, 0.037, 0.079], [0.333, 0.031, 0.23]], 0.028)),
]

const mirrorRim: Outline = [[-0.36, 0.22], [0.36, 0.22], [0.36, 1.37], [0.28, 1.54],
  [0.08, 1.66], [-0.09, 1.66], [-0.29, 1.54], [-0.36, 1.37]]
const glassOutline: Outline = [[-0.267, 0.33], [0.267, 0.33], [0.267, 1.36], [0.205, 1.47],
  [0.058, 1.559], [-0.073, 1.559], [-0.215, 1.47], [-0.267, 1.36]]
const oldSilver = tex('<rect width="16" height="32" fill="#697d82"/><path fill="#9aafb1" d="M0 10h4V8h3V6h4V4h5v6h-4v2H8v2H5v2H0zM0 21h3v-2h4v-2h3v-2h6v2h-5v2H7v2H4v2H0z"/><path fill="#c0c6b7" d="M0 11h4V9h3V7h4V5h5v2h-5v2H7v2H4v2H0z"/><path fill="#414f4d" d="M0 0h6v2H3v3H2v3H0zM16 0v13h-2V9h-2V5h-2V2H8V0zM0 24h2v4h4v4H0zM16 21v11H7v-2h5v-3h2v-6zM3 18h2v1H3zM11 22h2v2h-2z"/><path fill="#ae8b69" d="M0 4h2v3H0zM13 9h2v2h-2zM1 26h2v2H1zM13 27h2v2h-2z"/>', 16, 32)

function silveredGlass() {
  const glass = new ShapeGeometry(outline(glassOutline))
  const uv = glass.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 0.267) / 0.534, (uv.getY(i) - 0.33) / 1.229)
  return glass.translate(0, 0, 0.062)
}

export const standingMirror = [
  finish('#846649', wood, 0.24, board(mirrorRim, 0.11).translate(0, 0, -0.055),
    ...[-0.275, 0.275].map((x) => box([x, 0.085, 0.025], [0.143, 0.17, 0.36]))),
  finish('#a68a58', tarnish, 0.22, board(mirrorRim.map(([x, y]) => [x * 0.842, 0.94 + (y - 0.94) * 0.92]), 0.006).translate(0, 0, 0.055)),
  finish('#9eb1b2', oldSilver, 0.32, silveredGlass()),
  finish('#624f39', wood, 0.18, timber([0, 0.037, -0.39], [0, 1.06, -0.045], 0.09, 0.076)),
]

export const bareBranch = [
  finish('#705a42', wood, 0.18,
    timber([-0.21, 0.01, 0.07], [-0.06, 0.53, 0.03], 0.081, 0.077),
    timber([-0.06, 0.49, 0.03], [0.078, 0.91, 0.01], 0.063, 0.055),
    timber([0.075, 0.88, 0.01], [0.056, 1.17, -0.07], 0.038, 0.031),
    timber([-0.056, 0.5, 0.03], [-0.3, 0.77, -0.048], 0.035, 0.037),
    timber([0.059, 0.812, 0.012], [0.29, 1.06, 0.075], 0.029, 0.031),
    timber([0.194, 0.957, 0.045], [0.198, 1.11, 0.13], 0.016, 0.018)),
]

function picket(x: number, height: number, tilt: number) {
  return board([[-0.049, 0], [0.049, 0], [0.05, height - 0.094],
    [-0.009, height], [-0.053, height - 0.068]], 0.043).rotateZ(tilt).translate(x, 0.135, 0)
}

export const gardenGate = [
  finish('#685941', wood, 0.21,
    box([-0.429, 0.526, -0.026], [0.126, 1.05, 0.153], 0.014),
    box([0.421, 0.475, -0.018], [0.125, 0.95, 0.16], -0.017),
    timber([-0.375, 0.259, -0.024], [0.386, 0.212, -0.024], 0.087, 0.061),
    timber([-0.372, 0.706, -0.024], [0.386, 0.64, -0.024], 0.079, 0.061),
    timber([-0.346, 0.281, -0.044], [0.378, 0.61, -0.044], 0.077, 0.05)),
  finish('#9b8157', wood, 0.24, picket(-0.285, 0.75, 0.02), picket(-0.007, 0.78, 0.052), picket(0.268, 0.665, -0.024)),
  finish('#816f50', wood, 0.22, picket(-0.147, 0.7, -0.02), picket(0.129, 0.696, 0.04)),
  finish('#a58c67', tarnish, 0.26, box([0.287, 0.646, 0.058], [0.075, 0.093, 0.026]),
    box([0.355, 0.658, 0.083], [0.189, 0.033, 0.037], -0.14), box([0.437, 0.653, 0.076], [0.051, 0.084, 0.051]),
    box([-0.376, 0.72, 0.065], [0.132, 0.04, 0.029], -0.077), box([-0.377, 0.271, 0.065], [0.132, 0.04, 0.029], -0.07)),
]

// Open mesh draped across the tile, with the center sagging toward the floor.
export const looseNet = [
  finish('#a39074', fabric, 0.25,
    ...[-0.38, -0.19, 0, 0.19, 0.38].map((x) => cord([[x, 0.036, 0.3], [x * 0.91, 0.067, 0.13],
      [x * 0.87 + 0.035, 0.11, -0.08], [x * 0.78 + 0.055, 0.22 + x * 0.33, -0.27]], 0.013)),
    ...[[0.3, 0.036, 1, 0], [0.13, 0.067, 0.91, 0], [-0.08, 0.11, 0.87, 0.035], [-0.27, 0.22, 0.78, 0.055]]
      .map(([z, y, spread, offset], row) => cord([-0.38, -0.19, 0, 0.19, 0.38].map((x): V3 =>
        [x * spread + offset, y + (row === 3 ? x * 0.33 : 0), z]), row === 0 || row === 3 ? 0.019 : 0.013))),
]
