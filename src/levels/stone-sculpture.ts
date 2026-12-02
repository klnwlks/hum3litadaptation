// Shared geometry and finish for the Piedras Platas statues.
import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../engine/types'

type Point = [number, number, number]
type Ring = [...Point, width: number, depth: number]
type Tone = 'stone' | 'fold' | 'edge' | 'fault' | 'scree'

// Low-sided sections follow the pose; the half-step puts a broad plane at the front.
function loft(rings: Ring[], sides: number, folds = 0) {
  const positions: number[] = [], indices: number[] = []
  const centers = rings.map(([x, y, z]) => new Vector3(x, y, z))
  const tangent = new Vector3(), across = new Vector3(), front = new Vector3(), pole = new Vector3(0, 0, 1)
  const vertex = new Vector3()
  for (let j = 0; j < rings.length; j++) {
    tangent.subVectors(centers[Math.min(j + 1, rings.length - 1)], centers[Math.max(j - 1, 0)]).normalize()
    across.crossVectors(tangent, pole).normalize()
    front.crossVectors(across, tangent)
    const [, , , rx, rz] = rings[j]
    for (let i = 0; i < sides; i++) {
      const a = (i + 0.5) * 2 * Math.PI / sides
      const r = 1 + folds * Math.cos(3 * a + 0.55)
      vertex.copy(centers[j]).addScaledVector(across, Math.sin(a) * rx * r).addScaledVector(front, Math.cos(a) * rz * r)
      positions.push(vertex.x, vertex.y, vertex.z)
      const u = j * sides + i, v = j * sides + (i + 1) % sides
      if (j + 1 < rings.length) indices.push(u, v, u + sides, v, v + sides, u + sides)
      if (i > 0 && i < sides - 1) {
        if (j === 0) indices.push(0, i + 1, i)
        if (j === rings.length - 1) indices.push(j * sides, u, u + 1)
      }
    }
  }
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)).setIndex(indices)
}

export const palette = (stone: string, fold: string, edge: string, fault: string, scree: string) => ({ stone, fold, edge, fault, scree })

export function sculpture(colors: Record<Tone, string>) {
  const layers = new Map<Tone, BufferGeometry[]>()
  const add = (tone: Tone, geo: BufferGeometry) => {
    geo.deleteAttribute('uv').deleteAttribute('normal')
    const group = layers.get(tone)
    if (group) group.push(geo)
    else layers.set(tone, [geo])
  }
  const section = (tone: Tone, rings: Ring[], sides = 6, folds = 0) => add(tone, loft(rings, sides, folds))
  const chip = (tone: Tone, at: Point, size: Point, turn = 0) => {
    add(tone, new IcosahedronGeometry(1, 0).scale(...size).rotateY(turn).translate(...at))
  }
  const seam = (tone: Tone, pts: Point[], width: number) => section(tone, pts.map((p, i): Ring => {
    const w = width * (i === 0 || i === pts.length - 1 ? 0.45 : 1)
    return [...p, w, w]
  }), 3)
  const head = (at: Point, pitch: number, yaw: number, royal: boolean) => {
    const local: [Tone, BufferGeometry][] = []
    const ring = (tone: Tone, rings: Ring[]) => local.push([tone, loft(rings, 6)])
    const facet = (tone: Tone, p: Point, size: Point, roll = 0) => local.push([tone,
      new IcosahedronGeometry(1, 0).scale(...size).rotateZ(roll).translate(...p)])
    ring('stone', [
      [0, -0.135, 0.026, 0.066, 0.055], [0, -0.075, 0.005, 0.112, 0.085],
      [0, -0.012, -0.009, 0.116, 0.094], [0, 0.037, -0.009, 0.110, 0.116],
      [0, 0.115, -0.021, 0.098, 0.093],
    ])
    for (const side of [-1, 1]) {
      facet('fold', [side * 0.036, -0.003, 0.083], [0.032, 0.009, 0.012], side * 0.15)
    }
    facet('stone', [0, -0.035, 0.081], [0.025, 0.047, 0.044])
    facet('fold', [0, -0.092, 0.077], [0.033, 0.006, 0.010])
    if (royal) {
      ring('fold', [[0, 0.044, -0.014, 0.121, 0.119], [-0.014, 0.112, -0.024, 0.131, 0.122],
        [-0.046, 0.170, -0.045, 0.057, 0.056]])
      ring('edge', [[0, 0.047, -0.013, 0.124, 0.123], [-0.011, 0.078, -0.015, 0.132, 0.127]])
      facet('edge', [-0.006, 0.074, 0.102], [0.029, 0.044, 0.018], -0.16)
    } else {
      ring('fold', [[0, 0.047, -0.024, 0.119, 0.114], [0.021, 0.092, -0.022, 0.129, 0.119],
        [0.057, 0.137, -0.032, 0.068, 0.060]])
      facet('edge', [0.054, 0.096, 0.065], [0.052, 0.015, 0.020], 0.33)
    }
    for (const [tone, geo] of local) add(tone, geo.rotateX(pitch).rotateY(yaw).translate(...at))
  }
  const scree = (width: number, depth: number, count: number) => {
    section('scree', [[0, 0, 0, width * 0.94, depth * 0.91], [-0.01, 0.047, 0.01, width, depth],
      [0.018, 0.091, -0.016, width * 0.65, depth * 0.58]], 7, 0.13)
    for (let i = 0; i < count; i++) {
      const a = 1.6 + i * 2.4, r = 0.65 + (i % 4) * 0.16, size = 0.018 + (i % 3) * 0.012
      chip(i % 4 ? 'scree' : 'edge', [Math.sin(a) * width * r, size * 0.48, Math.cos(a) * depth * r], [size * 1.6, size * 0.8, size], a)
    }
  }
  const finish = (): ModelPart[] => [...layers].map(([tone, geos]) => {
    const flat = geos.map((geo) => {
      if (geo.index) {
        const mesh = geo.toNonIndexed()
        geo.dispose()
        return mesh
      }
      return geo
    })
    const geometry = mergeGeometries(flat)!.scale(0.68, 0.68, 0.68)
    for (const geo of flat) geo.dispose()
    // Split vertices let the game shader light each triangle as its own plane.
    geometry.computeVertexNormals()
    return { geometry, position: [0, 0, 0], color: colors[tone] }
  })
  return { section, chip, seam, head, scree, finish }
}

