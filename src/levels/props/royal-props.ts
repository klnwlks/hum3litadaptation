import { BoxGeometry, CylinderGeometry, LatheGeometry, Quaternion, TorusGeometry, Vector2, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Look, ModelPart, Vec } from '../../engine/types'
import { tex } from '../room'

type XYZ = [number, number, number]

const woodGrain = tex('<path fill="#3e2024" opacity=".65" d="M0 1h10v1H0zM4 5h12v2H8V6H4zM0 10h5v1H0zM7 13h9v1H7zM1 14h3v2H1z"/><path fill="#c48956" opacity=".48" d="M0 3h16v1H0zM1 8h7v1H1zM9 11h7v1H9zM4 15h10v1H4z"/>')
const goldFleck = tex('<path fill="#8e5c29" opacity=".58" d="M0 3h3v3H0zM7 6h5v2H7zM2 12h5v2H2zM11 11h3v5h-3z"/><path fill="#fff1aa" opacity=".58" d="M5 0h2v4H5zM12 3h2v3h-2zM0 8h4v1H0zM8 14h2v2H8z"/>')
const stoneMottle = tex('<path fill="#332130" opacity=".73" d="M0 0h6l5 6h5v3h-6L5 4H0zM0 10h4l2 3h4v3H5l-3-4H0z"/><path fill="#c1947b" opacity=".54" d="M0 4h5l4 5h7v1H9L5 5H0zM0 13h2l3 3H4zM12 0h4v2h-2z"/>')
const brocade = tex('<path fill="#943339" d="M0 0h16v3H0zM0 13h16v3H0zM8 3l5 5-5 5-5-5z"/><path fill="#b6744a" d="M0 1h16v1H0zM0 14h16v1H0zM8 5l3 3-3 3-3-3z"/><path fill="#672b37" d="M8 7h1v2H7V8h1zM0 7h2v2H0zM15 7h1v2h-1z"/>')
const glaze = tex('<path fill="#593d37" opacity=".27" d="M2 0h3v3H2zM10 4h6v2h-6zM1 9h4v4H1zM9 13h3v3H9z"/><path fill="#ffedbc" opacity=".5" d="M5 4h3v1H5zM0 7h3v1H0zM12 11h4v1h-4zM5 14h2v1H5z"/>')

const gold = { color: '#d7a34d', image: goldFleck, emission: 0.38 }
const paleGold = { color: '#f5ce79', image: goldFleck, emission: 0.53 }
const bronze = { color: '#805328', image: goldFleck, emission: 0.29 }
const stone = { color: '#644456', image: stoneMottle, emission: 0.17 }

function part(look: Look, geos: BufferGeometry[]): ModelPart {
  const geometry = mergeGeometries(geos)!
  for (const geo of geos) geo.dispose()
  return { ...look, geometry, position: [0, 0, 0], psx: true }
}

const box = (size: XYZ, at: XYZ) => new BoxGeometry(...size).translate(...at)
const disc = (top: number, bottom: number, height: number, y: number, sides = 8) =>
  new CylinderGeometry(top, bottom, height, sides).translate(0, y, 0)
const hoop = (radius: number, wire: number, y: number, sides = 12) =>
  new TorusGeometry(radius, wire, 4, sides).rotateX(Math.PI / 2).translate(0, y, 0)
const turned = (profile: [number, number][], sides = 8) =>
  new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), sides)

const up = new Vector3(0, 1, 0)
function rod(from: XYZ, to: XYZ, radius: number) {
  const axis = new Vector3(...to).sub(new Vector3(...from))
  const length = axis.length()
  return new CylinderGeometry(radius, radius, length, 6)
    .applyQuaternion(new Quaternion().setFromUnitVectors(up, axis.divideScalar(length)))
    .translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2)
}

export function closingCageBars(length: number, yaw: number): readonly ModelPart[] {
  const tubes = Array.from({ length: length * 2 }, (_, i) =>
    disc(0.038, 0.048, 4, 2, 5).translate((i + 0.5) / 2 - length / 2, 0, 0),
  )
  for (const y of [0.115, 3.87]) tubes.push(rod([-length / 2, y, 0], [length / 2, y, 0], 0.062))
  return [part({ ...paleGold, emission: 0.85 }, tubes.map((tube) => tube.rotateY(yaw)))]
}

// Keep textures at plank scale even on the long sides of the parsed table.
function plank(length: number, height: number, depth: number, y: number, z = 0) {
  const geometry = new BoxGeometry(length, height, depth, Math.ceil(length)).translate(0, y, z)
  const uv = geometry.getAttribute('uv'), normal = geometry.getAttribute('normal')
  for (let i = 0; i < uv.count; i++) {
    if (normal.getX(i) === 0) uv.setX(i, uv.getX(i) * Math.round(length))
  }
  return geometry
}

export function feastTable(size: Vec): readonly ModelPart[] {
  const length = size.x - 0.16, depth = size.y - 0.14, hx = length / 2, hz = depth / 2
  const frame: BufferGeometry[] = [plank(length - 0.16, 0.14, 0.11, 0.43, -hz + 0.15), plank(length - 0.16, 0.14, 0.11, 0.43, hz - 0.15)]
  for (const x of [-0.85, -0.3, 0.3, 0.85]) {
    frame.push(box([0.14, 0.13, depth - 0.24], [x * hx, 0.43, 0]))
    for (const z of [-hz + 0.24, hz - 0.24]) {
      frame.push(
        box([0.24, 0.075, 0.24], [x * hx, 0.0375, z]),
        disc(0.105, 0.072, 0.33, 0.235, 4).rotateY(Math.PI / 4).translate(x * hx, 0, z),
        box([0.24, 0.14, 0.24], [x * hx, 0.435, z]),
      )
    }
  }
  const top = 0.586
  const china = [[-0.84, 0.51, 0.19], [-0.59, -0.5, 0.21], [-0.31, 0.55, 0.17],
    [0.12, -0.54, 0.2], [0.42, 0.49, 0.22], [0.81, -0.47, 0.18], [0.88, 0.51, 0.2]]
    .map(([x, z, r]) => turned([[0, 0], [r * 0.6, 0], [r, 0.036], [r * 0.94, 0.049],
      [r * 0.72, 0.023], [0, 0.023]]).translate(x * hx, top, z * hz))
  china.push(turned([[0, 0], [0.22, 0], [0.37, 0.047], [0.36, 0.066], [0.28, 0.039], [0, 0.039]], 10)
    .scale(1, 1, 0.64).rotateY(0.14).translate(-0.06 * hx, top + 0.01, -0.025))
  const cups: BufferGeometry[] = [], redCups: BufferGeometry[] = []
  for (const [i, [x, z, scale]] of [[-0.8, 0.22, 0.92], [-0.48, -0.61, 1], [-0.25, 0.82, 0.88],
    [0.23, -0.4, 1.1], [0.49, 0.24, 0.92], [0.74, 0.78, 0.96]].entries()) {
    const goblet = i % 3 !== 1
    const profile: [number, number][] = goblet
      ? [[0, 0], [0.081, 0], [0.081, 0.025], [0.036, 0.047], [0.031, 0.083], [0.068, 0.1],
        [0.097, 0.16], [0.088, 0.172], [0.069, 0.133], [0.043, 0.113], [0, 0.113]]
      : [[0, 0], [0.065, 0], [0.085, 0.125], [0.071, 0.132], [0.057, 0.033], [0, 0.033]]
    ;(goblet ? cups : redCups).push(turned(profile, 7).scale(scale, scale, scale).translate(x * hx, top, z * hz))
  }
  return [
    part({ color: '#76503a', image: woodGrain, emission: 0.16 }, frame),
    part({ color: '#aa7250', image: woodGrain, emission: 0.18 }, [plank(length - 0.06, 0.075, depth - 0.04, 0.5235), plank(length, 0.025, depth, top - 0.0125)]),
    part({ color: '#712d3a', image: brocade, emission: 0.19 }, [plank(length - 0.18, 0.01, 0.61, top + 0.005)]),
    part({ color: '#e1c19a', image: glaze, emission: 0.25 }, china),
    part({ color: '#5d9d90', image: glaze, emission: 0.29 }, cups),
    part({ color: '#a95c4e', image: glaze, emission: 0.28 }, redCups),
  ]
}

function makeGoldenCage(): readonly ModelPart[] {
  const bars = [disc(0.416, 0.419, 0.087, 0.088)]
  const gilding: BufferGeometry[] = [disc(0.413, 0.442, 0.052, 0.026, 12), disc(0.433, 0.415, 0.032, 0.144, 12),
    hoop(0.39, 0.028, 0.731), disc(0.043, 0.09, 0.076, 1.06), new TorusGeometry(0.076, 0.022, 4, 10).translate(0, 1.151, 0)]
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * Math.PI / 6, x = Math.sin(a), z = Math.cos(a)
    bars.push(disc(0.02, 0.025, 0.593, 0.4325, 6).translate(0.378 * x, 0, 0.378 * z))
    if (i % 2 === 0) gilding.push(
      rod([0.378 * x, 0.73, 0.378 * z], [0.312 * x, 0.875, 0.312 * z], 0.023),
      rod([0.312 * x, 0.875, 0.312 * z], [0.169 * x, 0.991, 0.169 * z], 0.023),
      rod([0.169 * x, 0.991, 0.169 * z], [0.048 * x, 1.046, 0.048 * z], 0.023),
    )
  }
  // The closed hatch sits proud of the bars so it doesn't fill the interior silhouette.
  gilding.push(box([0.34, 0.038, 0.036], [0, 0.598, 0.376]), box([0.34, 0.039, 0.036], [0, 0.245, 0.376]),
    box([0.031, 0.35, 0.036], [-0.165, 0.422, 0.371]), box([0.031, 0.35, 0.036], [0.165, 0.422, 0.371]),
    box([0.081, 0.061, 0.034], [0.151, 0.395, 0.396]))
  return [part(gold, bars), part(paleGold, gilding)]
}

// Ground-anchored, centered in a single tile; the display reuses this exact cage.
export const goldenCage = makeGoldenCage()

const displayHeight = 0.64
export const cageOnDisplay: readonly ModelPart[] = [
  part(stone, [disc(0.405, 0.465, 0.087, 0.0435), disc(0.336, 0.392, 0.274, 0.224),
    disc(0.254, 0.326, 0.145, 0.422), disc(0.443, 0.27, 0.107, 0.5485)]),
  part(bronze, [disc(0.405, 0.42, 0.038, 0.092), disc(0.347, 0.355, 0.028, 0.364),
    disc(0.453, 0.443, 0.038, displayHeight - 0.019)]),
  ...goldenCage.map((piece): ModelPart => ({ ...piece, position: [0, displayHeight, 0] })),
]

function makeCageDoor(): readonly ModelPart[] {
  const jambs: BufferGeometry[] = [box([0.88, 0.046, 0.16], [0, 0.023, -0.25])]
  const gilt: BufferGeometry[] = [disc(0.04, 0.068, 0.075, 1.35).translate(0, 0, -0.25)]
  for (const side of [-1, 1]) {
    const x = side * 0.385
    jambs.push(box([0.068, 1.04, 0.068], [x, 0.52, -0.25]),
      rod([x, 1.025, -0.25], [side * 0.257, 1.245, -0.25], 0.041),
      rod([side * 0.257, 1.245, -0.25], [0, 1.338, -0.25], 0.04))
    gilt.push(box([0.109, 0.097, 0.112], [x, 0.093, -0.25]), box([0.106, 0.067, 0.1], [x, 1.025, -0.25]))
  }
  // The leaf shares the left jamb's hinge and swings clear of the arched opening.
  const leaf = (t: number, y: number): XYZ => [-0.385 + 0.328 * t, y, -0.25 + 0.605 * t]
  for (const t of [0, 0.34, 0.67, 1]) {
    gilt.push(rod(leaf(t, 0.13), leaf(t, 1.05), t === 0 || t === 1 ? 0.032 : 0.024))
  }
  for (const y of [0.143, 0.53, 1.036]) gilt.push(rod(leaf(0, y), leaf(1, y), 0.03))
  for (const y of [0.25, 0.93]) jambs.push(disc(0.055, 0.055, 0.09, y).translate(...leaf(0, 0)))
  return [part(bronze, jambs), part(paleGold, gilt)]
}
export const openCageDoor = makeCageDoor()

const lockAngle = -Math.PI * 0.75
export const cageLockAndKey: readonly ModelPart[] = [
  part(stone, [disc(0.218, 0.26, 0.079, 0.0395), disc(0.096, 0.154, 0.32, 0.239),
    box([0.37, 0.243, 0.206], [0, 0.4785, 0]).rotateY(lockAngle)]),
  part(gold, [disc(0.182, 0.205, 0.037, 0.089), disc(0.137, 0.094, 0.065, 0.378),
    box([0.307, 0.196, 0.046], [0, 0.48, 0.108]).rotateY(lockAngle)]),
  part({ color: '#4d3226', image: goldFleck, emission: 0.14 }, [
    new CylinderGeometry(0.079, 0.079, 0.018, 8).rotateX(Math.PI / 2).translate(0, 0.476, 0.133).rotateY(lockAngle),
  ]),
  part({ ...paleGold, color: '#fff1b5', emission: 0.77 }, [
    rod([0, 0.476, 0.139], [0, 0.476, 0.296], 0.026),
    box([0.041, 0.055, 0.024], [0, 0.444, 0.207]), box([0.04, 0.07, 0.023], [0, 0.443, 0.253]),
    new TorusGeometry(0.073, 0.023, 4, 8).rotateY(0.48).translate(0, 0.476, 0.31),
  ].map((geo) => geo.rotateY(lockAngle))),
]

export const emptyPerch: readonly ModelPart[] = [
  part(stone, [disc(0.242, 0.289, 0.096, 0.048), disc(0.093, 0.211, 0.14, 0.183)]),
  part(gold, [disc(0.233, 0.248, 0.029, 0.103), disc(0.047, 0.082, 0.61, 0.535),
    disc(0.07, 0.045, 0.06, 0.741), disc(0.093, 0.049, 0.089, 0.831),
    rod([0, 0.71, 0], [-0.282, 0.897, 0], 0.034), rod([0, 0.71, 0], [0.282, 0.897, 0], 0.034)]),
  part({ color: '#965b3c', image: woodGrain, emission: 0.39 }, [rod([-0.372, 0.924, 0], [0.372, 0.924, 0], 0.052)]),
  part(paleGold, [-1, 1].map((side) => disc(0.034, 0.065, 0.075, 0).rotateZ(-side * Math.PI / 2).translate(side * 0.381, 0.924, 0))),
]
