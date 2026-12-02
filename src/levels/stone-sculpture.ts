// Shared geometry and finish for the Piedras Platas statues.
import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../engine/types'
import { tex } from './room'

type Point = [number, number, number]
type Ring = [...Point, width: number, depth: number]
type Tone = 'stone' | 'fold' | 'edge' | 'fault' | 'scree'

// Translucent mineral grain; the same surface can sit over different stone colors.
let seed = 81
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
const grain = tex(Array.from({ length: 520 }, (_, i) => {
  const x = Math.floor(random() * 128), y = Math.floor(random() * 128)
  const size = i < 80 ? 3 : 1
  return `<rect x="${x}" y="${y}" width="${size}" height="${size === 3 ? 2 : 1}" fill="${i % 3 === 0 ? '#d1c8ac' : '#35383b'}" opacity="${size === 3 ? 0.2 : 0.38}"/>`
}).join(''), 128)

// Elliptical sections along a pose: one continuous surface from shoulder to wrist, etc.
function loft(rings: Ring[], sides: number, flutes = 0, face = false) {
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
      const a = i * 2 * Math.PI / sides
      const s = Math.sin(a), c = Math.cos(a)
      const r = 1 + flutes * (Math.sin(7 * a + j * 0.28) + 0.4 * Math.cos(3 * a - j * 0.41))
      const z = face && c > 0 ? c ** 0.45 : c
      vertex.copy(centers[j]).addScaledVector(across, s * rx * r).addScaledVector(front, z * rz * r)
      positions.push(vertex.x, vertex.y, vertex.z)
      const u = j * sides + i, v = j * sides + (i + 1) % sides
      if (j + 1 < rings.length) indices.push(u, v, u + sides, v, v + sides, u + sides)
      if (i > 0 && i < sides - 1) {
        if (j === 0) indices.push(0, i + 1, i)
        if (j === rings.length - 1) indices.push(j * sides, u, u + 1)
      }
    }
  }
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)).setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export const palette = (stone: string, fold: string, edge: string, fault: string, scree: string) => ({ stone, fold, edge, fault, scree })

export function sculpture(colors: Record<Tone, string>) {
  const layers = new Map<Tone, BufferGeometry[]>()
  const add = (tone: Tone, geo: BufferGeometry) => {
    geo.deleteAttribute('uv')
    const group = layers.get(tone)
    if (group) group.push(geo)
    else layers.set(tone, [geo])
  }
  const section = (tone: Tone, rings: Ring[], sides = 12, flutes = 0) => add(tone, loft(rings, sides, flutes))
  const chip = (tone: Tone, at: Point, size: Point, turn = 0, detail = 0) => {
    add(tone, new IcosahedronGeometry(1, detail).scale(...size).rotateY(turn).translate(...at))
  }
  const seam = (tone: Tone, pts: Point[], width: number) => section(tone, pts.map((p, i): Ring => {
    const w = width * (i === 0 || i === pts.length - 1 ? 0.45 : 1)
    return [...p, w, w]
  }), 5)
  const head = (at: Point, pitch: number, yaw: number, royal: boolean) => {
    const local: [Tone, BufferGeometry][] = []
    const ring = (tone: Tone, rings: Ring[], face = false) => local.push([tone, loft(rings, 16, 0.012, face)])
    const facet = (tone: Tone, p: Point, size: Point, roll = 0) => local.push([tone,
      new IcosahedronGeometry(1, 1).scale(...size).rotateZ(roll).translate(...p)])
    ring('stone', [
      [0, -0.143, 0.030, 0.029, 0.040], [0, -0.119, 0.026, 0.064, 0.054],
      [0, -0.085, 0.008, 0.083, 0.074], [0, -0.041, 0, 0.094, 0.090],
      [0, 0.002, -0.010, 0.086, 0.085], [0, 0.046, -0.009, 0.092, 0.091],
      [0, 0.098, -0.019, 0.082, 0.080], [0, 0.128, -0.021, 0.044, 0.046],
    ], true)
    for (const side of [-1, 1]) {
      facet('stone', [side * 0.092, -0.030, -0.004], [0.022, 0.037, 0.019])
      facet('fold', [side * 0.040, -0.007, 0.072], [0.029, 0.009, 0.013], side * 0.13)
      facet('stone', [side * 0.041, 0.009, 0.078], [0.034, 0.012, 0.011], side * 0.15)
    }
    facet('stone', [0, -0.027, 0.077], [0.019, 0.041, 0.038], -0.10)
    facet('stone', [0, -0.058, 0.092], [0.024, 0.016, 0.019])
    facet('fold', [0, -0.093, 0.079], [0.027, 0.005, 0.012], 0.09)
    if (royal) {
      ring('fold', [[0, 0.038, -0.014, 0.096, 0.091], [-0.005, 0.068, -0.013, 0.111, 0.105], [-0.010, 0.103, -0.018, 0.112, 0.100],
        [-0.021, 0.140, -0.033, 0.094, 0.078], [-0.037, 0.162, -0.044, 0.045, 0.041]])
      ring('edge', [[0, 0.047, -0.013, 0.100, 0.096], [-0.007, 0.067, -0.012, 0.113, 0.107], [-0.011, 0.079, -0.015, 0.112, 0.103]])
      facet('edge', [-0.006, 0.074, 0.102], [0.029, 0.044, 0.018], -0.16)
      facet('stone', [-0.006, 0.074, 0.114], [0.012, 0.020, 0.010], -0.16)
    } else {
      ring('fold', [[0, 0.047, -0.024, 0.095, 0.085], [0.011, 0.080, -0.022, 0.104, 0.098],
        [0.028, 0.116, -0.023, 0.097, 0.084], [0.052, 0.133, -0.032, 0.055, 0.047]])
      facet('edge', [0.054, 0.096, 0.065], [0.052, 0.015, 0.020], 0.33)
    }
    for (const [tone, geo] of local) add(tone, geo.rotateX(pitch).rotateY(yaw).translate(...at))
  }
  const scree = (width: number, depth: number, count: number) => {
    section('scree', [[0, 0, 0, width * 0.94, depth * 0.91], [-0.01, 0.047, 0.01, width, depth],
      [0.017, 0.082, -0.006, width * 0.81, depth * 0.76], [0.009, 0.091, -0.016, width * 0.54, depth * 0.52]], 12, 0.13)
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
    const p = geometry.attributes.position, n = geometry.attributes.normal
    const uv = new Float32Array(p.count * 2)
    // Project grain per triangle so it crosses sculpted parts without stretching around small details.
    for (let i = 0; i < p.count; i += 3) {
      const x = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2))
      const y = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2))
      const z = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2))
      for (let j = i; j < i + 3; j++) {
        uv[j * 2] = (x > z && x > y ? p.getZ(j) : p.getX(j)) * 2.4
        uv[j * 2 + 1] = (y > x && y > z ? p.getZ(j) : p.getY(j)) * 2.4
      }
    }
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    return { geometry, position: [0, 0, 0], color: colors[tone], ...(tone === 'fault' ? {} : { image: grain }) }
  })
  return { section, chip, seam, head, scree, finish }
}

