import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three'
import type { ModelPart, Thing } from '../../engine/types'
import { photo } from '../room'
import { foliage } from '../tabor/woodland'

type Knot = [x: number, y: number, z: number, radius: number]

// Sweep an irregular, tapering bark cross-section along each woody limb.
function wood(knots: Knot[], fluted = false): ModelPart {
  const curve = new CatmullRomCurve3(knots.map(([x, y, z]) => new Vector3(x, y, z)))
  const sides = fluted ? 20 : 8
  const steps = (knots.length - 1) * 5
  const frames = curve.computeFrenetFrames(steps, false)
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const point = new Vector3()
  for (let row = 0; row <= steps; row++) {
    const t = row / steps
    const at = curve.getUtoTmapping(t, 0) * (knots.length - 1)
    const section = Math.min(knots.length - 2, Math.floor(at))
    const f = at - section
    const radius = knots[section][3] * (1 - f) + knots[section + 1][3] * f
    curve.getPointAt(t, point)
    for (let side = 0; side <= sides; side++) {
      const u = side / sides, a = u * 2 * Math.PI
      const r = radius * (1 + 0.09 * Math.cos(3 * a + t) + (fluted ? 0.14 * Math.cos(7 * a - t * 3) : 0))
      const n = frames.normals[row], b = frames.binormals[row]
      const c = Math.cos(a) * r, s = Math.sin(a) * r
      positions.push(point.x + n.x * c + b.x * s, point.y + n.y * c + b.y * s, point.z + n.z * c + b.z * s)
      uv.push(u, t * (fluted ? 2 : 1))
      if (row < steps && side < sides) {
        const i = row * (sides + 1) + side, j = i + sides + 1
        indices.push(i, i + 1, j, i + 1, j + 1, j)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return { color: '#c9d2e0', image: photo('silver-bark'), emission: fluted ? 1.85 : 1.25, geometry, position: [0, 0, 0] }
}

const model: ModelPart[] = [
  wood([[0, -0.12, 0, 1.13], [-0.17, 0.82, 0.08, 0.86], [-0.22, 2.05, -0.06, 0.62], [0.06, 3.21, -0.13, 0.49], [0.37, 4.43, -0.47, 0.24], [0.47, 5.25, -0.68, 0.02]], true),
]

// Buttresses emerge from the trunk and run into the ground between the statues.
for (const [x, z, spread] of [[-1.9, 1.07, 0.43], [1.66, 0.78, 0.47], [0.7, -1.82, 0.39], [-1.52, -1.24, 0.35], [-0.8, 1.71, 0.27]]) {
  model.push(wood([[x * 0.12, 1.26, z * 0.13, spread], [x * 0.53, 0.39, z * 0.42, spread * 0.81], [x, 0.11, z, spread * 0.4], [x * 1.22, 0.006, z * 1.16, 0.006]]))
}

const boughs: Knot[][] = [
  [[-0.26, 2.1, 0.02, 0.48], [-1.08, 3.04, 0.04, 0.39], [-2.36, 3.47, -0.30, 0.23], [-3.55, 4.1, -0.64, 0.02]],
  [[0.16, 2.47, -0.23, 0.41], [1.22, 3.16, -0.58, 0.31], [2.42, 3.48, -0.76, 0.19], [3.61, 4.29, -1.07, 0.015]],
  [[-0.07, 2.75, 0.04, 0.32], [-0.23, 3.55, 1.12, 0.24], [-0.78, 3.84, 2.2, 0.12], [-1.28, 4.39, 2.8, 0.012]],
  [[0.02, 3.1, -0.52, 0.29], [-0.71, 3.85, -1.26, 0.21], [-1.79, 4.37, -2.42, 0.012]],
  [[0.52, 3.42, -0.41, 0.25], [1.24, 4.2, 0.32, 0.16], [1.92, 4.64, 1.62, 0.012]],
]

const leaves = (id: string, x: number, z: number, width: number, bottom: number, height: number): Thing =>
  ({ ...foliage(id, x, z, width, bottom, height, 'silver-crown'), emission: 0.95 })

export const goldenCanopy: Thing[] = []
for (const [i, bough] of boughs.entries()) {
  model.push(wood(bough))
  const [x, y, z] = bough[bough.length - 1]
  const [fx, fy, fz, r] = bough[bough.length - 2]
  const fork = i % 2 === 0 ? 0.85 : -0.85
  model.push(wood([[fx, fy, fz, r * 0.72], [fx + fork * 0.42, fy + 0.41, fz + 0.53, r * 0.47], [fx + fork, fy + 0.78, fz + 0.99, 0.008]]))
  goldenCanopy.push(
    leaves(`silver-leaves:${i}`, 13.5 + x, 11.5 + z, 2.75, y - 0.58, 1.5),
    leaves(`silver-leaves:${i}:fork`, 13.5 + fx + fork, 12.49 + fz, 1.85, fy + 0.38, 1.2),
  )
}
goldenCanopy.push(leaves('silver-leaves:crest', 13.97, 10.82, 3.4, 4.55, 1.58))

const pod = new IcosahedronGeometry(1).scale(0.085, 0.15, 0.085)
for (const [x, y, z] of [[-2.18, 3.04, -0.03], [-0.68, 3.28, 2.13], [1.62, 3.8, 1.25], [2.59, 3.12, -0.91]]) {
  model.push(wood([[x, y + 0.1, z, 0.018], [x - 0.08, y + 0.77, z - 0.13, 0.012]]))
  model.push({ geometry: pod, position: [x, y, z], color: '#e6f4ff', emission: 1.4 })
}

// Sparse sparks around the live tips, with the center and ground left quiet.
const spark = new IcosahedronGeometry(0.024)
for (const [i, bough] of boughs.entries()) {
  const [x, y, z] = bough[bough.length - 1]
  for (let j = 0; j < 5; j++) {
    const angle = (i * 11 + j) * 2.4
    const r = 0.45 + j * 0.16
    model.push({ geometry: spark, position: [x + r * Math.cos(angle), y - 0.92 + j * 0.19, z + r * Math.sin(angle)],
      color: j % 3 ? '#a9d8ff' : '#ffffff', emission: 1.7 })
  }
}

export const goldenTreeModel = model
