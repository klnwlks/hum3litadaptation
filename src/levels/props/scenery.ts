import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, LatheGeometry,
  Matrix4, PlaneGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../../engine/types'
import { tex, type Piece } from '../room'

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
  ({ geometry: new TorusGeometry(radius, wire, 3, 8), color, at, rot, scale })
const tube = (color: string, points: V3[], radius: number): Part => ({
  geometry: new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), points.length, radius, 3),
  color, at: [0, 0, 0],
})
const flat: V3 = [-Math.PI / 2, 0, 0]

const stoneGrain = tex('<path fill="#221d23" opacity=".63" d="M0 0h7l2 2-5 2H0zM12 1h4v5l-4-1-3-2zM0 7l4-1 2 3-2 2H0zM7 10h4l2 2h3v4h-5l-3-2H5z"/><path fill="#a59d86" opacity=".46" d="M5 4h4l2 2-4 2-2-2zM1 12h4l2 3H1zM12 7h4v2h-5z"/>')
const wood = tex('<path fill="#28191a" opacity=".65" d="M0 2h10v1H0zM6 4h10v2H9V5H6zM0 7h5v2H0zM8 9h8v1H8zM0 13h11v1H0zM13 12h3v4h-3z"/><path fill="#9d7952" opacity=".47" d="M0 0h13v1H0zM1 5h5v1H1zM4 10h12v1H4zM1 15h10v1H1z"/>')
const rust = tex('<path fill="#251713" opacity=".75" d="M0 0h4v4H2v5H0zM10 0h6v3h-3v3h-3zM3 8h4v3h4v5H2v-3h1zM13 8h3v6h-3z"/><path fill="#a3653d" opacity=".8" d="M4 1h3v3h2v2H5V4H4zM8 7h5v2h-3v2H8zM11 13h3v3h-3z"/>')
const oxide = tex('<path fill="#1e3129" opacity=".88" d="M0 0h7v2H4v3H0zM12 0h4v8h-4V5h-2V2h2zM0 10h3v3h5v3H0zM11 10h5v6h-3v-3h-2z"/><path fill="#9a774a" opacity=".8" d="M0 3h2v4H0zM3 11h4v3H3zM11 2h3v4h-3zM14 12h2v4h-2z"/><path fill="#b8ac86" opacity=".55" d="M5 6h5v1H5zM7 8h3v1H7z"/>')
const moss = tex('<path fill="#292a1e" opacity=".75" d="M0 0h6v2h3v3H4v3H0zM11 3h5v7h-3V7h-2zM0 12h5v4H0zM9 11h3v2h4v3H8z"/><path fill="#637045" opacity=".7" d="M1 0h4v2H3v4H1zM13 4h3v3h-3zM9 13h4v2H9z"/><path stroke="#827253" opacity=".6" d="M0 10h13M6 6h3M2 14h5"/>')
const chip = (color: string, at: V3, scale: V3, rot?: V3): Part =>
  ({ geometry: new IcosahedronGeometry(1, 0), color, at, scale, rot })
const weathered = (parts: Part[], image = stoneGrain): ModelPart[] => assemble(parts).map((part) => {
  part.geometry.computeVertexNormals()
  return { ...part, image, psx: true }
})

const prism = (color: string, at: V3, outline: [number, number][], depth: number, rot = flat): Part => {
  const geometry = new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: false })
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2)
  return { geometry, color, at, rot }
}

const featherGrain = tex('<path fill="#454651" opacity=".6" d="M0 1l5 3v1L0 2zm0 5l5 3v1L0 7zm0 5l5 3v1L0 12zm8-10 5 3v1L8 2zm0 5 5 3v1L8 7zm0 5 5 3v1l-5-3z"/><path fill="#ede1c7" opacity=".45" d="M3 0h2v1H3zm6 3h3v1H9zm-4 8h3v1H5zm8 1h2v1h-2z"/>')

export const feather = weathered([
  prism('#b6b8b3', [0, 0.018, 0], [[-0.23, 0], [-0.17, -0.06], [-0.05, -0.094], [0.04, -0.085],
    [0.02, -0.066], [0.11, -0.072], [0.22, -0.036], [0.31, 0.026], [0.14, 0.015], [-0.03, 0]], 0.013),
  prism('#787e79', [0, 0.015, 0], [[-0.23, 0], [-0.11, 0.052], [-0.035, 0.075], [-0.047, 0.057],
    [0.055, 0.078], [0.17, 0.064], [0.31, 0.026], [0.14, 0.015], [-0.03, 0]], 0.012),
  tube('#ddd7bb', [[-0.34, 0.018, 0.025], [-0.18, 0.036, 0.003], [0.04, 0.035, -0.006], [0.29, 0.031, -0.025]], 0.009),
], featherGrain).map((part): ModelPart => ({ ...part, rotation: [0, -0.42, 0] }))

const steelGrain = tex('<path fill="#344456" opacity=".5" d="M0 3h5v1H0zm6 4h7v1H6zm-3 6h8v1H3z"/><path fill="#faf3cd" opacity=".55" d="M9 2h6v1H9zM2 9h8v1H2zm11 5h3v1h-3z"/>')
const steel = '#aebcc8'
const edge = '#edf3ef'
const grip: [number, number][] = [[-0.33, -0.035], [-0.29, -0.06], [-0.09, -0.055], [-0.06, -0.031],
  [-0.06, 0.036], [-0.29, 0.054], [-0.33, 0.027]]

function smallKnife(at: V3, rot: V3) {
  return bladeProp([
    prism(steel, at, [[-0.06, -0.057], [0.14, -0.07], [0.28, -0.024], [0.38, 0.049], [-0.06, 0.066]], 0.027, rot),
    prism(edge, at, [[-0.06, -0.06], [0.14, -0.073], [0.28, -0.024], [0.38, 0.049],
      [0.22, -0.002], [0.12, -0.035], [-0.06, -0.026]], 0.034, rot),
    prism('#51413a', at, grip, 0.04, rot),
  ])
}

function bladeProp(parts: Part[]): ModelPart[] {
  return weathered(parts, steelGrain).map((part) =>
    part.color === steel || part.color === edge ? { ...part, emission: part.color === edge ? 0.58 : 0.34 } : { ...part, image: wood },
  )
}

export const steelKnife = smallKnife([0, 0.018, 0], [-Math.PI / 2, 0, -0.42])
export const shoreKnife = smallKnife([0, 0.32, 0], [0, 0.35, 1.36])
  .map((part) => part.emission ? { ...part, emission: part.emission + 0.12 } : part)

export const gardenShears = bladeProp([
  ...[-1, 1].flatMap((side) => [
    prism(steel, [0, 0.022, 0], [[-0.04, -0.04 * side], [0.12, 0.015 * side], [0.39, 0.115 * side],
      [0.29, 0.145 * side], [0.01, 0.045 * side]], 0.021),
    slab('#795431', [-0.146, 0.034, side * 0.067], [0.22, 0.043, 0.039], [0, side * 0.44, 0]),
    ring('#a77640', [-0.29, 0.039, side * 0.13], 0.066, 0.017, flat, [1.3, 1, 1]),
  ]),
  rod(edge, [0, 0.044, 0], 0.031, 0.031, 0.025),
])

export const paletteKnife = bladeProp([
  prism('#604736', [0, 0.02, 0], grip, 0.047),
  prism(steel, [0, 0.045, 0], [[-0.08, -0.02], [0.04, -0.022], [0.17, -0.084], [0.34, -0.034],
    [0.37, 0.02], [0.2, 0.088], [0.06, 0.022], [-0.08, 0.022]], 0.021),
  prism('#a76569', [0, 0.068, 0], [[0.17, -0.043], [0.25, -0.018], [0.26, 0.027], [0.2, 0.046], [0.145, 0.012]], 0.005),
])

export const toySword = weathered([
  prism('#c7925e', [0, 0.021, 0], [[-0.18, -0.064], [0.31, -0.054], [0.43, -0.014],
    [0.44, 0.024], [0.34, 0.063], [-0.18, 0.067]], 0.052, [-Math.PI / 2, 0, 0.48]),
  prism('#6e4635', [0, 0.016, 0], [[-0.44, -0.043], [-0.19, -0.043], [-0.19, -0.13], [-0.13, -0.14],
    [-0.115, 0.13], [-0.18, 0.138], [-0.19, 0.042], [-0.44, 0.046]], 0.069, [-Math.PI / 2, 0, 0.48]),
], wood)

// Keep the knife and its stand in the same interaction tile, apart from the feast clutter.
const carvingAt: V3 = [0, 0.6, 0]
const carvingRot: V3 = [-Math.PI / 2, 0, -0.44]
export const carvingKnife = bladeProp([
  slab('#584036', [0, 0.547, 0], [0.94, 0.098, 0.65]),
  ...[-0.363, 0.363].flatMap((x) => [-0.237, 0.237].map((z) =>
    slab('#46332a', [x, 0.26, z], [0.082, 0.52, 0.082]))),
  prism(steel, carvingAt, [[-0.1, -0.061], [0.2, -0.083], [0.39, -0.039], [0.47, 0.074], [-0.1, 0.092]], 0.031, carvingRot),
  prism(edge, carvingAt, [[-0.1, -0.065], [0.2, -0.087], [0.39, -0.039], [0.47, 0.074],
    [0.32, -0.01], [0.16, -0.045], [-0.1, -0.031]], 0.038, carvingRot),
  prism('#825333', carvingAt, grip, 0.059, carvingRot),
  ...[-0.15, -0.27].map((x) => rod(edge, [x * Math.cos(0.44), 0.659, x * Math.sin(0.44)], 0.017, 0.017, 0.008)),
])

export const harvestHook = weathered([
  prism(steel, [0, 0, 0], [[-0.052, 0.24], [-0.08, 0.4], [-0.034, 0.51], [0.08, 0.557], [0.2, 0.52],
    [0.253, 0.423], [0.22, 0.333], [0.154, 0.291], [0.18, 0.398], [0.14, 0.456], [0.04, 0.453], [0.012, 0.375], [0.025, 0.24]], 0.039, [0, 0.3, 0]),
  rod('#705338', [-0.01, 0.145, 0.008], 0.044, 0.047, 0.265, [0, 0, 0.14]),
], rust).map((part) => part.color === steel ? { ...part, emission: 0.48 } : part)

export const paleAster = weathered([
  tube('#58683e', [[-0.05, 0, 0.035], [-0.01, 0.16, 0], [0.037, 0.31, -0.022]], 0.018),
  blob('#6b8553', [-0.052, 0.134, 0.016], [0.084, 0.019, 0.034], [0, -0.36, -0.38]),
  ...Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI * 2 / 9
    return blob('#d6a1b6', [0.037 + Math.cos(a) * 0.076, 0.317, -0.022 + Math.sin(a) * 0.076],
      [0.059, 0.016, 0.025], [0, -a, 0.12])
  }),
  blob('#d9b46b', [0.037, 0.33, -0.022], [0.052, 0.026, 0.05]),
], moss)

export const calamansiPile = weathered(([
  [-0.106, 0.076, 0.052], [0.069, 0.083, 0.081], [0.01, 0.075, -0.088],
] as V3[]).flatMap(([x, y, z], i) => [
  chip(['#839947', '#98a444', '#697f3d'][i], [x, y, z], [0.102, 0.094, 0.097], [0, i, 0]),
  blob('#4e6333', [x + 0.027, y + 0.079, z - 0.018], [0.057, 0.012, 0.023], [0, i, 0.25]),
]), moss)

export const exposedRoots = weathered([
  tube('#604735', [[-0.55, 0.015, 0.3], [-0.24, 0.068, 0.16], [0.04, 0.15, 0.03], [0.23, 0.06, -0.2], [0.48, 0.014, -0.34]], 0.071),
  tube('#4b392d', [[-0.43, 0.015, -0.29], [-0.19, 0.085, -0.15], [0.04, 0.076, 0.025], [0.37, 0.05, 0.21]], 0.05),
  tube('#775d43', [[0.015, 0.081, 0.02], [0.074, 0.066, 0.21], [0.2, 0.013, 0.44]], 0.036),
], wood)

export const clearedGround = weathered([
  prism('#413429', [0, 0.008, 0], [[-0.41, -0.13], [-0.33, -0.33], [-0.08, -0.38], [0.33, -0.28],
    [0.42, -0.06], [0.31, 0.26], [0.065, 0.34], [-0.31, 0.29]], 0.011),
  chip('#685545', [-0.32, 0.024, 0.12], [0.09, 0.046, 0.062]),
  chip('#584638', [0.3, 0.027, -0.18], [0.082, 0.044, 0.055]),
])

export const cutTrace = weathered([
  prism('#763b37', [0, 0.011, 0], [[-0.25, -0.018], [-0.09, -0.048], [0.01, -0.03],
    [0.21, 0.033], [0.041, 0.02], [-0.064, 0.009], [-0.16, 0.001]], 0.009),
  chip('#55302b', [0.08, 0.013, -0.1], [0.037, 0.012, 0.029]),
])

export const trailSnag = weathered([
  tube('#654d39', [[-0.51, 0.075, -0.27], [-0.27, 0.17, -0.16], [0.09, 0.23, 0.14], [0.49, 0.12, 0.24]], 0.115),
  tube('#755b46', [[-0.18, 0.17, -0.075], [-0.32, 0.27, 0.095], [-0.48, 0.35, 0.17]], 0.057),
  tube('#4f3c31', [[0.13, 0.205, 0.13], [0.31, 0.32, -0.07], [0.43, 0.4, -0.19]], 0.067),
], wood)

export const lookoutLedge = weathered([
  prism('#555750', [0, -0.035, 0], [[-0.46, -0.26], [-0.26, -0.4], [0.32, -0.34], [0.49, -0.05],
    [0.33, 0.31], [0.04, 0.41], [-0.34, 0.27]], 0.25),
  prism('#6c6c60', [0, 0.179, 0], [[-0.36, -0.21], [-0.24, -0.29], [0.25, -0.26], [0.39, -0.016],
    [0.21, 0.25], [-0.2, 0.26]], 0.104),
  chip('#424338', [-0.35, 0.073, 0.34], [0.19, 0.12, 0.15]),
])

export const trailRockfall = weathered([
  chip('#64645d', [-0.19, 0.2, 0.02], [0.34, 0.39, 0.36], [0.33, 0.42, 0.15]),
  chip('#504d46', [0.21, 0.14, 0.07], [0.28, 0.24, 0.32], [-0.2, 0.8, -0.34]),
  chip('#7e786c', [0.37, 0.056, -0.23], [0.13, 0.1, 0.12]),
])

export const galleryBench = weathered([
  prism('#765239', [0, 0.3, 0], [[-0.46, -0.14], [-0.41, -0.21], [0.38, -0.21], [0.46, -0.16],
    [0.46, 0.15], [0.4, 0.2], [-0.43, 0.2], [-0.46, 0.16]], 0.092),
  slab('#423027', [0, 0.278, 0], [0.76, 0.076, 0.31]),
  ...[-0.31, 0.31].flatMap((x) => [
    slab('#514032', [x, 0.15, 0], [0.12, 0.3, 0.27], [0, 0, x * -0.19]),
    slab('#342720', [x, 0.033, 0], [0.16, 0.066, 0.35]),
  ]),
], wood)

const leaf: [number, number][] = [[0, 0], [-0.074, 0.09], [-0.015, 0.14], [0.02, 0.24], [0.064, 0.11]]

export const overgrownChair = weathered([
  prism('#514636', [0, 0.26, 0], [[-0.26, -0.22], [0.22, -0.23], [0.26, -0.13],
    [0.22, 0.2], [-0.22, 0.21], [-0.26, 0.11]], 0.057),
  ...[-1, 1].flatMap((s) => [
    slab('#514636', [s * 0.19, 0.14, 0.17], [0.06, 0.28, 0.059], [0.08, 0, -s * 0.12]),
    slab('#564737', [s * 0.196, 0.3, -0.19], [0.057, 0.6, 0.06], [-0.15, 0, s * 0.045]),
  ]),
  slab('#62523e', [0, 0.55, -0.235], [0.43, 0.09, 0.063], [0, 0, -0.08]),
  slab('#493e30', [-0.116, 0.426, -0.214], [0.063, 0.22, 0.035], [-0.13, 0, -0.1]),
  slab('#493e30', [0.086, 0.414, -0.214], [0.058, 0.2, 0.037], [-0.13, 0, 0.23]),
  tube('#36432a', [[0.16, 0.03, 0.19], [0.24, 0.26, 0.18], [0.17, 0.315, 0.04], [0.15, 0.46, -0.2], [0.29, 0.54, -0.24]], 0.018),
  prism('#647448', [0.2, 0.31, 0.07], leaf, 0.006, [-1.18, 0.1, -1.29]),
  prism('#52603a', [0.12, 0.41, -0.16], leaf, 0.006, [-0.35, 0.3, 1.84]),
  prism('#687448', [0.23, 0.51, -0.23], leaf, 0.006, [0.52, -0.23, -1.38]),
], moss)

const leather = tex('<path fill="#160f15" opacity=".8" d="M0 0h8v2H5v3H2v4H0zM12 4h4v8h-3V9h-3V7h2zM5 9h3v3h3v4H4v-3H2v-2h3z"/><path fill="#bd9775" opacity=".62" d="M0 1h5v1H0zM10 2h2v1h-2zM11 10h2v1h-2zM4 13h2v2H4zM14 15h2v1h-2z"/>')
const caseOutline: [number, number][] = [[-0.45, -0.122], [-0.35, -0.195], [-0.17, -0.2],
  [0.03, -0.14], [0.36, -0.094], [0.43, -0.056], [0.43, 0.056], [0.36, 0.094],
  [0.03, 0.14], [-0.17, 0.2], [-0.35, 0.195], [-0.45, 0.122]]

export const violinCase = [
  ...weathered([
    prism('#43302a', [0, 0.008, 0], caseOutline, 0.068),
    prism('#644838', [0, 0.076, 0], caseOutline, 0.019),
    prism('#38262a', [0, 0.096, 0], caseOutline.map(([x, z]) => [x * 0.964, z * 0.93]), 0.023),
    tube('#5c4033', [[-0.11, 0.073, 0.166], [-0.084, 0.064, 0.229], [0.031, 0.064, 0.207], [0.054, 0.073, 0.136]], 0.014),
    slab('#9b8158', [-0.24, 0.075, 0.2], [0.043, 0.044, 0.018]),
    slab('#907653', [0.2, 0.074, 0.119], [0.032, 0.034, 0.015]),
  ], leather),
  ...weathered([
    prism('#a46839', [0, 0.12, 0], [[-0.352, -0.054], [-0.293, -0.109], [-0.2, -0.112], [-0.158, -0.064],
      [-0.108, -0.057], [-0.061, -0.086], [-0.002, -0.081], [0.054, -0.03], [0.054, 0.03], [-0.002, 0.081],
      [-0.061, 0.086], [-0.108, 0.057], [-0.158, 0.064], [-0.2, 0.112], [-0.293, 0.109], [-0.352, 0.054]], 0.043),
    slab('#3b2922', [0.097, 0.158, 0], [0.29, 0.029, 0.038]),
    slab('#7d4f30', [0.259, 0.162, 0], [0.065, 0.045, 0.075]),
    slab('#613a23', [-0.256, 0.168, 0], [0.09, 0.014, 0.041]),
    slab('#b79763', [-0.148, 0.177, 0], [0.018, 0.031, 0.094]),
    slab('#c8ac79', [-0.015, 0.196, 0], [0.47, 0.005, 0.018]),
    slab('#816144', [-0.057, 0.136, 0.119], [0.47, 0.011, 0.013], [0, 0.13, 0]),
  ], wood),
]

const linen = tex('<path fill="#403039" opacity=".37" d="M0 0h7v2H3v2H0zM13 1h3v6h-3V4h-3V3h3zM0 10h2v3h4v3H0zM11 9h5v7h-5v-2h2v-3h-2z"/><path stroke="#b2a593" opacity=".47" d="M3 6h7M2 8h5m2 0h3M7 13h4"/>')
const quiltCloth = tex('<path fill="#241c22" opacity=".32" d="M0 4h3v2h2v3H2v3H0zM12 4h4v5h-2V7h-2zM7 10h2v2h1v2H7z"/><path stroke="#ceb48e" opacity=".63" d="M0 1.5h16"/><path stroke="#1e171b" opacity=".55" d="M0 3.5h16M0 15.5h16"/><path stroke="#b69b82" opacity=".4" d="M4 7h4m1-2h3M3 12h2m6 0h3"/>')

function bedFrame(length: number) {
  const end = length / 2
  return [
    ...weathered([
      ...[-0.36, 0.36].map((x) => slab('#664536', [x, 0.199, 0], [0.061, 0.095, length])),
      ...[-0.35, 0.35].flatMap((x) => [
        slab('#59392e', [x, 0.239, -end], [0.087, 0.478, 0.085]),
        slab('#59392e', [x, 0.157, end], [0.087, 0.314, 0.085]),
      ]),
      slab('#784e3b', [0, 0.34, -end], [0.67, 0.185, 0.064]),
      slab('#51342a', [0, 0.369, -end + 0.035], [0.56, 0.086, 0.018]),
      slab('#714b3c', [0, 0.227, end], [0.64, 0.117, 0.069]),
    ], wood),
    ...weathered([
      prism('#95836a', [0, 0.224, 0], [[-0.34, -end], [0.34, -end], [0.37, -end + 0.06], [0.37, end - 0.06],
        [0.32, end], [-0.32, end], [-0.37, end - 0.06], [-0.37, -end + 0.06]], 0.093),
      prism('#c9b697', [-0.035, 0.314, -end + 0.14], [[-0.24, -0.06], [-0.17, -0.111], [0.21, -0.103],
        [0.24, -0.042], [0.18, 0.11], [-0.2, 0.115], [-0.25, 0.039]], 0.045, [flat[0], 0, 0.11]),
    ], linen),
  ]
}

// Turn the quilt over the mattress edges before dropping it down the sides and foot.
function bedQuilt(length: number, color: string, crest: number): ModelPart {
  const rows = [0, 0.18, 0.39, 0.59, 0.81, 0.94, 1]
  const columns = [-0.432, -0.388, -0.21, crest * 0.15, 0.22, 0.39, 0.431]
  const width = columns.length
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  for (let row = 0; row < rows.length; row++) {
    const v = rows[row]
    const ripple = Math.sin(row * 1.6 + crest)
    const fold = [0.075, 0.112, 0.03, 0.063, 0.019, 0.012, 0][row]
    for (let col = 0; col < width; col++) {
      const edge = col === 0 || col === width - 1
      const foot = row === rows.length - 1
      const x = columns[col] + ripple * 0.016
      const y = edge ? 0.213 + 0.032 * ripple * (col === 0 ? 1 : -1)
        : foot ? 0.232 : 0.33 + fold * [0, 0.1, 0.58, 1, 0.37, 0.13, 0][col]
      const skew = foot ? 0 : x * crest * (1 - v) * 0.36 + (col % 2) * (1 - v) * 0.036
      const z = -length / 2 + 0.32 + v * (length - 0.262) + skew
      positions.push(x, y, z)
      uv.push(col / (width - 1), v)
      if (col < width - 1 && row < rows.length - 1) {
        const i = row * width + col
        indices.push(i, i + width, i + 1, i + 1, i + width, i + width + 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const faceted = geometry.toNonIndexed()
  faceted.computeVertexNormals()
  return { geometry: faceted, position: [0, 0, 0], color, image: quiltCloth, psx: true }
}

const brotherBedLength = 1.64
const princeBedLength = 1.82
const smallBed = bedFrame(brotherBedLength)
export const brotherBeds = [
  [...smallBed, bedQuilt(brotherBedLength, '#69534f', -0.71)],
  [...smallBed, bedQuilt(brotherBedLength, '#535b63', 0.41)],
] as const
export const princeBed = [...bedFrame(princeBedLength), bedQuilt(princeBedLength, '#70483f', 0.81)]

export const trailMarker: ModelPart[] = [
  ...weathered([
    slab('#48473c', [0, 0.26, 0], [0.22, 0.52, 0.67]),
    slab('#5e5d50', [0, 0.51, 0.02], [0.23, 0.13, 0.67], [0.08, 0, 0]),
    chip('#514d39', [0, 0.034, -0.01], [0.2, 0.11, 0.45]),
  ]),
  ...[-1, 1].map((side): ModelPart => ({
    geometry: new PlaneGeometry(0.65, 0.39), position: [side * 0.118, 0.31, 0],
    rotation: [0, side * Math.PI / 2, 0], color: '#555044', psx: true,
    image: tex('<path fill="#282a24" d="M0 0h12v2H6v3H0zM24 0h8v5h-4zM0 10h4v3h4v3H0zM26 13h6v7H20v-3h6z"/><path fill="#807351" opacity=".62" d="M4 1h17v1H4zM2 17h17v1H2z"/><path fill="none" stroke="#b9a77b" d="M4.5 8V4l1.5 2L7.5 4v4M10.5 4.5h3v3h-3zM16.5 4v3.5h3V4M22.5 8V4l3 3.5V4M27 4.5h4m-2 0V8M3 11.5h4m-2 0V16M9.5 16v-4.5h3V16m-3-1.5h3M15.5 11.5h2l1 1-1 1 1 1-1 1h-2zM21.5 11.5h3v4h-3zM27.5 16v-4.5h2l1 1-1 1h-2m2 0 1 2"/>', 32, 20),
  })),
]

export const witheredWreath = weathered([
  ...[0, 1].map((i) => ring(i ? '#63503b' : '#3d3329', [0, 0.035 + i * 0.025, 0], 0.29 + i * 0.028, 0.031, [flat[0], 0, i * 0.28], [1, 0.86, 1])),
  ...Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.4
    return chip(i % 3 === 0 ? '#82714f' : '#555735', [Math.cos(a) * 0.32, 0.07, Math.sin(a) * 0.29],
      [0.075, 0.019, 0.032], [0, -a + 0.5, 0.2])
  }),
  slab('#804841', [-0.025, 0.05, 0.34], [0.045, 0.02, 0.18], [0, -0.4, 0]),
  slab('#804841', [0.05, 0.05, 0.36], [0.044, 0.02, 0.2], [0, 0.4, 0]),
], wood)

export const oldCage = weathered([
  slab('#493a30', [0, 0.04, 0], [0.78, 0.08, 0.67]),
  slab('#694935', [0, 0.64, 0], [0.77, 0.06, 0.67], [0, 0.04, -0.035]),
  ...[-0.35, 0.35].flatMap((x) => [-0.29, 0.29].map((z) =>
    slab('#593c2c', [x, 0.33, z], [0.05, 0.62, 0.05]))),
  ...[-0.19, 0, 0.19].map((x, i) => slab('#624637', [x, 0.34, -0.28], [0.032, 0.58, 0.034], [0, 0, (i - 1) * 0.12])),
  ...[-0.13, 0.02, 0.16].flatMap((z, i) => [-0.34, 0.34].map((x) =>
    slab('#624637', [x, 0.34, z], [0.033, 0.58, 0.034], [0.12 * (i - 1), 0, 0]))),
  ...[0.12, 0.32, 0.53].map((y) => slab('#805135', [-0.27, y, 0.39], [0.3, 0.035, 0.035], [0, 0.7, 0])),
  rod('#926141', [-0.18, 0.33, 0.47], 0.018, 0.018, 0.44, [0, 0, 0.12]),
  tube('#a18a61', [[0.11, 0.67, -0.13], [0.35, 0.62, -0.14], [0.38, 0.42, -0.03], [0.41, 0.32, 0.17]], 0.012),
  tube('#a18a61', [[0.28, 0.67, -0.21], [0.37, 0.6, -0.07], [0.36, 0.48, 0.12], [0.39, 0.34, 0.06]], 0.012),
], rust)

export const emptyFrame = weathered([0, 1].flatMap((i) => {
  const color = i ? '#7e6144' : '#473325', width = i ? 0.035 : 0.085, z = i ? -0.438 : -0.475
  return [
    ...[0.13, 1.04].map((y) => slab(color, [0, y, z], [0.86, width, 0.05])),
    ...[-0.4, 0.4].map((x) => slab(color, [x, 0.585, z], [width, 0.94, 0.05])),
  ]
}), wood)

export const namelessPlaque = weathered([
  slab('#48433b', [0, 0.025, 0], [0.43, 0.05, 0.26]),
  slab('#6a5c48', [0, 0.24, 0], [0.075, 0.44, 0.075]),
  slab('#a08858', [0, 0.47, 0], [0.62, 0.23, 0.055], [-0.22, 0, 0]),
  slab('#746344', [0, 0.477, 0.028], [0.56, 0.17, 0.012], [-0.22, 0, 0]),
])

export const wateringCan = weathered([
  { geometry: new LatheGeometry([[0, 0.014], [0.155, 0.014], [0.19, 0.05], [0.175, 0.26], [0.135, 0.31], [0.092, 0.31], [0.092, 0.26], [0, 0.26]]
      .map(([x, y]) => new Vector2(x, y)), 6), color: '#566963', at: [0, 0, 0] },
  ring('#6e7b70', [0, 0.302, 0], 0.113, 0.015, flat),
  tube('#65766b', [[-0.14, 0.23, 0], [-0.29, 0.27, 0], [-0.32, 0.15, 0], [-0.16, 0.095, 0]], 0.028),
  rod('#617f84', [0.29, 0.21, 0], 0.024, 0.042, 0.32, [0, 0, -1.05]),
  rod('#809da0', [0.435, 0.295, 0], 0.048, 0.027, 0.04, [0, 0, -1.05]),
], oxide)

export const harvestBasket: ModelPart[] = [
  {
    geometry: new LatheGeometry([[0, 0.02], [0.22, 0.02], [0.31, 0.23], [0.29, 0.23], [0.2, 0.048], [0, 0.048]]
      .map(([x, y]) => new Vector2(x, y)), 8),
    position: [0, 0, 0], color: '#725532', psx: true,
    image: tex('<rect width="16" height="16" fill="#836238"/><path d="M0 0h16M0 4h16M0 8h16M0 12h16M1 0v4m8-4v4M5 4v4m8-4v4M1 8v4m8-4v4M5 12v4m8-4v4" stroke="#35291f" stroke-width="2"/><path d="M3 2h4m4 0h4M0 6h3m4 0h4M3 10h4m4 0h4M0 14h3m4 0h4" stroke="#b28b54"/><path fill="#302d20" opacity=".72" d="M0 4h3v5h3v4H0zM11 10h4v6h-4z"/>'),
  },
  ...weathered([
    ring('#bc965b', [0, 0.23, 0], 0.30, 0.025, flat),
    tube('#bc965b', [[-0.29, 0.23, 0], [-0.2, 0.38, 0], [0, 0.44, 0], [0.2, 0.38, 0], [0.29, 0.23, 0]], 0.022),
  ], wood),
]

// Section stations for the open hull: length, half-beam, keel, gunwale.
const hullStations = [
  [-0.94, 0, 0.33, 0.41], [-0.76, 0.23, 0.10, 0.37], [-0.43, 0.36, 0.044, 0.385],
  [-0.04, 0.414, 0.026, 0.395], [0.38, 0.355, 0.055, 0.439], [0.71, 0.20, 0.17, 0.49], [0.95, 0, 0.46, 0.55],
]

function hullStrip(profile: V3[]): BufferGeometry {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const width = profile.length
  hullStations.forEach(([x, beam, keel, rail], i) => {
    profile.forEach(([span, rise, inset], j) => {
      positions.push(x, keel + (rail - keel) * rise + inset * (beam / 0.414), span * beam)
      uv.push((x + 0.94) / 1.89, j / (width - 1))
      if (i < hullStations.length - 1 && j < width - 1) {
        const k = i * width + j
        indices.push(k, k + width, k + 1, k + 1, k + width, k + width + 1)
      }
    })
  })
  const grid = new BufferGeometry()
  grid.setAttribute('position', new Float32BufferAttribute(positions, 3))
  grid.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  grid.setIndex(indices)
  return grid.toNonIndexed()
}

const saltStrakes = tex('<path fill="#282720" opacity=".77" d="M0 6h32v4H0zM0 5h12v1H0zm21 5h11v1H21z"/><path fill="#3f5040" opacity=".71" d="M0 3h10v1h8V3h14v2H0zm0 8h7v1h8v-1h17v2H0z"/><path fill="#bb9365" opacity=".53" d="M1 1h11v1H1zM16 1h14v1H16zM0 14h9v1H0zm11 0h12v1H11zm16 0h5v1h-5z"/><path fill="#261d1b" opacity=".57" d="M3 2h3v2H3zM26 3h2v2h-2zM12 11h7v1h-7zM8 13h2v2H8z"/>', 32, 16)
const bilgeBoards = tex('<path fill="#2d231e" opacity=".72" d="M0 3h32v1H0zm0 4h32v1H0zm0 4h32v1H0zM4 5h10v2H8v1H4zm12 4h11v2H16z"/><path fill="#a4865a" opacity=".47" d="M3 1h13v1H3zm18 3h8v1h-8zM0 10h9v1H0zm9 4h17v1H9z"/>', 32, 16)

export const beachedBoat = [
  ...weathered([
    { geometry: hullStrip([[-1, 1, 0], [-0.88, 0.62, 0], [-0.57, 0.2, 0], [0, 0, 0], [0.57, 0.2, 0], [0.88, 0.62, 0], [1, 1, 0]]), color: '#72503b', at: [0, 0, 0] },
  ], saltStrakes),
  ...weathered([
    { geometry: hullStrip([[0.89, 1, 0.008], [0.73, 0.54, 0.02], [0.49, 0.22, 0.035], [0, 0.1, 0.041], [-0.49, 0.22, 0.035], [-0.73, 0.54, 0.02], [-0.89, 1, 0.008]]), color: '#574032', at: [0, 0, 0] },
  ], bilgeBoards),
  ...weathered([
    ...[hullStrip([[1, 1, 0], [0.89, 1, 0.008]]), hullStrip([[-0.89, 1, 0.008], [-1, 1, 0]])]
      .map((geometry): Part => ({ geometry, color: '#976e4d', at: [0, 0, 0] })),
    slab('#845f44', [-0.43, 0.277, 0], [0.17, 0.048, 0.57], [0, 0.04, 0]),
    slab('#77563a', [0.33, 0.293, 0], [0.16, 0.053, 0.58], [0, -0.055, -0.025]),
    slab('#5e4030', [0.72, 0.43, 0], [0.075, 0.053, 0.315]),
    slab('#74553b', [-0.20, 0.32, 0.11], [1.03, 0.029, 0.026], [0, 0.22, 0.025]),
    prism('#99754f', [0.34, 0.317, -0.012], [[-0.06, -0.016], [0.048, -0.047], [0.245, -0.046],
      [0.29, -0.018], [0.287, 0.039], [0.11, 0.062], [0.01, 0.024]], 0.022, [flat[0], 0, -0.22]),
  ], wood),
]

export const seashell = weathered([
  ...Array.from({ length: 5 }, (_, i) => chip(i % 2 ? '#93715f' : '#c6a98e',
    [(i - 2) * 0.048, 0.051, -Math.abs(i - 2) * 0.018], [0.035, 0.043, 0.146 - Math.abs(i - 2) * 0.01], [0, (2 - i) * 0.35, 0])),
  chip('#8c665b', [0, 0.037, 0.085], [0.081, 0.037, 0.057]),
])

const trailLeather = tex('<path fill="#211714" opacity=".66" d="M0 0h7v2H4v3H0zM12 0h4v6h-4V4h-2V2h2zM0 11h3v3h4v2H0zm9 2h3v-2h4v5H9z"/><path stroke="#bc9464" opacity=".68" d="M2 5v5m11-5v4M4 11h7m-6 2h4"/>')

export const droppedSatchel = [
  ...weathered([
    prism('#68422e', [0, 0.012, 0], [[-0.27, -0.122], [-0.205, -0.208], [0.15, -0.204], [0.235, -0.116],
      [0.232, 0.147], [0.11, 0.202], [-0.2, 0.169], [-0.281, 0.083]], 0.123, [flat[0], 0, 0.17]),
    prism('#815839', [0.002, 0.135, -0.046], [[-0.22, 0.14], [-0.24, -0.06], [-0.12, -0.115],
      [0.069, -0.13], [0.197, -0.071], [0.197, 0.11], [0.123, 0.169], [-0.154, 0.151]], 0.018, [flat[0], 0, 0.17]),
    slab('#5b3727', [0.012, 0.15, 0.081], [0.053, 0.023, 0.144], [0, -0.17, 0]),
    tube('#714833', [[-0.251, 0.068, -0.033], [-0.391, 0.024, -0.154], [-0.318, 0.016, -0.346], [-0.05, 0.021, -0.32], [0.129, 0.014, -0.381]], 0.019),
  ], trailLeather),
  ...weathered([
    ...[-0.021, 0.035].map((x) => slab('#a18046', [x, 0.168, 0.11], [0.013, 0.013, 0.06])),
    ...[0.083, 0.137].map((z) => slab('#a18046', [0.007, 0.168, z], [0.064, 0.013, 0.013])),
    slab('#b99054', [0.007, 0.172, 0.111], [0.008, 0.014, 0.048], [0, 0.12, 0]),
  ]),
]

const sole: [number, number][] = [[-0.053, -0.036], [-0.07, 0.054], [-0.042, 0.112], [0.022, 0.125],
  [0.064, 0.094], [0.063, 0.033], [0.035, -0.04], [-0.009, -0.055]]
const heel: [number, number][] = [[-0.041, -0.075], [0.034, -0.079], [0.04, -0.151], [0.013, -0.18],
  [-0.03, -0.167], [-0.048, -0.125]]

export const shoreTracks = weathered(
  ([[-0.267, 0.257, -0.48], [-0.121, 0.013, -0.82], [0.162, -0.074, -0.54], [0.304, -0.311, -0.67]] as V3[])
    .flatMap(([x, z, yaw], i) => [sole, heel].map((outline) => prism(
      '#705944', [x, 0.004, z], outline.map(([u, v]) => [i % 2 ? -u : u, v * (1 - i * 0.035)]), 0.003, [flat[0], 0, yaw],
    ))),
)

export const traceFlowers = weathered(([[-0.14, 0.08, 0.23], [0.12, 0.05, 0.31], [0.04, -0.1, 0.37]] as V3[]).flatMap(([x, z, h], i) => [
  slab('#535638', [x, h / 2, z], [0.012, h, 0.012], [0, 0, i % 2 ? 0.11 : -0.13]),
  chip('#656049', [x - 0.023, h * 0.52, z], [0.055, 0.012, 0.023], [0, i, -0.3]),
  ...[0, 1, 2].map((j) => chip(i === 1 ? '#845c79' : '#ad8798',
    [x + Math.cos(j * 2.1) * 0.044, h, z + Math.sin(j * 2.1) * 0.044], [0.056, 0.018, 0.035], [0, -j * 2.1, 0.41])),
]))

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

// Looks only: a level gives a placed piece its `lines`.
const piece = (parts: Part[], height: number): Piece => ({ color: parts[0].color, height, model: assemble(parts), lines: [] })

export const hornbill: Piece = {
  id: 'e_hornbill',
  ...piece(bird({
    back: '#242422', belly: '#2d2d2a', head: '#2a2a28', beak: '#e0ac3c', size: 2.2, tail: '#e6e2cf',
    extra: [blob('#c98a22', [0.12, 0.17, 0], [0.07, 0.04, 0.025])],
  }), 0.9),
}

export const colasisi: Piece = {
  id: 'e_colasisi',
  ...piece(bird({
    back: '#3e7f3a', belly: '#78a24a', head: '#4d8f3f', beak: '#c9bf8a', size: 1.7,
    extra: [blob('#d03a2c', [0.085, 0.15, 0], [0.058, 0.03, 0.052]), blob('#e6a14f', [0.1, 0.04, 0], [0.03, 0.03, 0.045])],
  }), 0.9),
}

export const mountainWhiteEye: Piece = {
  id: 'e_white_eye',
  ...piece(bird({
    back: '#6f7f3c', belly: '#bfc29a', head: '#7c8c46', beak: '#3a3c38', size: 1.7,
    extra: [blob('#f1ead2', [0.11, 0.1, 0.04], [0.022, 0.022, 0.012]), blob('#f1ead2', [0.11, 0.1, -0.04], [0.022, 0.022, 0.012])],
  }), 0.9),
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
  id: 'e_butterfly', ...piece(butterflyParts('#d98a3c', '#8f4f2a', 1.6, 0.55), 0.7),
}
export const birdwing: Piece = {
  id: 'e_birdwing', ...piece(butterflyParts('#1f2528', '#e0b94e', 3, 0.65), 0.9),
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
  ], 1.2),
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
  ], 0.8),
}

export const mushrooms: Piece = {
  id: 'e_mushrooms',
  ...piece([[0, 0, 0.1, 0.13], [0.15, 0.05, 0.07, 0.09], [-0.1, -0.12, 0.06, 0.07], [0.04, 0.14, 0.05, 0.06]].flatMap(([x, z, h, r]): Part[] => [
    rod('#d8ceb4', [x, h * 0.9, z], r * 0.28, r * 0.35, h * 1.8, [0, 0, 0]),
    blob('#c9a266', [x, h * 1.8, z], [r, r * 0.5, r], undefined, 0.5),
  ]), 0.3),
}

export const wildflowers: Piece = {
  id: 'e_wildflowers',
  ...piece([[0, 0, '#b0609e'], [0.12, 0.08, '#e0c25a'], [-0.1, 0.1, '#c9708a'], [0.05, -0.12, '#e0c25a'], [-0.14, -0.06, '#b0609e']].flatMap(([x, z, c], i): Part[] => {
    const h = 0.22 + (i % 3) * 0.06
    return [rod('#3f6a38', [x as number, h / 2, z as number], 0.006, 0.008, h), blob(c as string, [x as number, h + 0.01, z as number], [0.045, 0.03, 0.045])]
  }), 0.4),
}

export const log: Piece = {
  id: 'e_log',
  ...piece([
    rod('#4a3a2a', [0, 0.17, 0], 0.17, 0.19, 1.4, [0, 0, Math.PI / 2]),
    rod('#7a6246', [0.7, 0.17, 0], 0.15, 0.15, 0.02, [0, 0, Math.PI / 2]),
    blob('#4c6a3a', [-0.1, 0.33, 0.02], [0.4, 0.06, 0.12]),
    rod('#4a3a2a', [0.2, 0.33, 0.14], 0.03, 0.045, 0.28, [0.9, 0, 0]),
    spike('#6a4f3a', [-0.55, 0.06, 0.18], 0.06, 0.12, [0, 0, Math.PI / 2]),
  ], 0.4),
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
  ], 0.6),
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
  ], 0.2),
}

// Rotating a finished prop about its center keeps groups from looking stamped.
export function yawed(model: readonly ModelPart[], yaw: number): ModelPart[] {
  return model.map((part) => ({ ...part, rotation: [0, yaw, 0] }))
}
