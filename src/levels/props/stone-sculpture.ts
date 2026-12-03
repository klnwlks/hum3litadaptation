// Shared geometry and finish for carved and petrified stone.
import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../../engine/types'
import { photo } from '../room'

type Point = [number, number, number]
type Ring = [...Point, width: number, depth: number]
type Tone = 'stone' | 'fold' | 'edge' | 'fault' | 'scree'

export type SculptureSection = (tone: Tone, rings: Ring[], sides?: number, folds?: number) => void

const SURFACES = {
  rock: { image: photo('statue-rock'), repeat: 1.65 },
  sandstone: { image: photo('statue-sandstone'), repeat: 1.25 },
  moss: { image: photo('statue-moss'), repeat: 5 },
  marble: { image: photo('statue-marble'), repeat: 1.4 },
}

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

export function sculpture(colors: Record<Tone, string>, surface: keyof typeof SURFACES) {
  const layers = new Map<Tone, BufferGeometry[]>()
  const add = (tone: Tone, geo: BufferGeometry) => {
    geo.deleteAttribute('uv').deleteAttribute('normal')
    const group = layers.get(tone)
    if (group) group.push(geo)
    else layers.set(tone, [geo])
  }
  const section: SculptureSection = (tone, rings, sides = 6, folds = 0) => add(tone, loft(rings, sides, folds))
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
    // Three rings give the face a jaw and brow without separate features.
    local.push(['stone', loft([
      [0, -0.135, 0.018, 0.084, 0.065],
      [0, -0.018, 0, 0.150, 0.117],
      [0, 0.078, -0.012, 0.107, 0.094],
    ], 4)])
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
    section('scree', [[0, 0, 0, width * 0.96, depth * 0.92], [-0.027, 0.052, 0.016, width, depth],
      [0.027, 0.089, -0.025, width * 0.66, depth * 0.61]], 6, 0.16)
    for (let i = 0; i < count; i++) {
      const a = 1.3 + i * 2.4, size = 0.050 - i * 0.007
      chip(i === 1 ? 'fold' : 'scree', [Math.sin(a) * width * 0.89, size * 0.5, Math.cos(a) * depth * 0.93],
        [size * 1.5, size * 0.84, size], a)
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
    const color = colors[tone]
    if (tone === 'fault') return { geometry, position: [0, 0, 0], color }
    const { image, repeat } = SURFACES[surface]
    const { position, normal } = geometry.attributes
    const uv = new Float32Array(position.count * 2)
    // Project in model space at one density; narrow parts don't stretch a whole tile of grain.
    for (let i = 0; i < position.count; i += 3) {
      const x = Math.abs(normal.getX(i)), y = Math.abs(normal.getY(i)), z = Math.abs(normal.getZ(i))
      const top = y >= Math.max(x, z)
      const side = !top && x > z
      for (let j = i; j < i + 3; j++) {
        uv[j * 2] = (side ? position.getZ(j) : position.getX(j)) * repeat
        uv[j * 2 + 1] = (top ? -position.getZ(j) : position.getY(j)) * repeat
      }
    }
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    return { geometry, position: [0, 0, 0], color, image }
  })
  return { section, chip, seam, head, scree, finish }
}

type MossPatch = readonly [...Point, width: number, height: number, depth: number]

// Author patches against stone surfaces; the growth batches use the same tile scale as the sculpture.
export function stoneGrowth(patches: MossPatch[], vines: Point[][] = []) {
  const { chip, section, seam, finish } = sculpture(palette('#526839', '#35482d', '#73834a', '#35482d', '#405437'), 'moss')
  for (const [i, [x, y, z, w, h, d]] of patches.entries()) {
    chip('scree', [x, y, z], [w, h, d], i * 1.29)
    chip(i % 2 ? 'stone' : 'edge', [x + w * 0.39, y + h * 0.24, z + d * 0.24], [w * 0.64, h * 0.77, d * 0.67], i + 0.4)
  }
  for (const path of vines) {
    seam('fold', path, 0.017)
    for (let i = 1; i < path.length; i++) {
      const [x, y, z] = path[i]
      const side = i % 2 ? -1 : 1
      section(i % 2 ? 'stone' : 'edge', [
        [x, y, z, 0.007, 0.006], [x + side * 0.043, y + 0.023, z + 0.021, 0.036, 0.013],
        [x + side * 0.081, y + 0.045, z + 0.022, 0.004, 0.004],
      ], 4)
    }
  }
  return finish()
}

