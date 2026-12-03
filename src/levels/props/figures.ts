import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../../engine/types'

type Palette = { robe: string; trim: string; skin: string; hair: string }
type Pose = 'offering' | 'toasting' | 'praising'
type Headwear = 'crown' | 'cap' | 'none'

// Facing +z before `yaw`; six-sided sections and one-piece limbs keep the silhouette PSX-coarse.
export function figure({ robe, trim, skin, hair }: Palette, pose: Pose, headwear: Headwear, yaw = 0): readonly ModelPart[] {
  const cloth: BufferGeometry[] = [], edging: BufferGeometry[] = [], flesh: BufferGeometry[] = [], dark: BufferGeometry[] = []
  const limb = (from: [number, number, number], to: [number, number, number], radius: number) => {
    const [x, y, z] = to.map((v, i) => v - from[i])
    return new BoxGeometry(radius * 2, Math.hypot(x, y, z), radius * 2)
      .rotateX(Math.atan2(z, Math.hypot(x, y))).rotateZ(-Math.atan2(x, y))
      .translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2)
  }

  // Long robe to the floor, a narrower chest, and a sash where they meet.
  cloth.push(new CylinderGeometry(0.15, 0.25, 0.6, 6).translate(0, 0.3, 0))
  cloth.push(new CylinderGeometry(0.105, 0.15, 0.25, 6).translate(0, 0.72, 0))
  edging.push(new CylinderGeometry(0.152, 0.158, 0.045, 6).translate(0, 0.6, 0))
  edging.push(new CylinderGeometry(0.252, 0.258, 0.04, 6).translate(0, 0.02, 0))
  flesh.push(new IcosahedronGeometry(0.085, 0).scale(1, 1.15, 1).translate(0, 0.94, 0))
  flesh.push(new CylinderGeometry(0.04, 0.05, 0.06, 5).translate(0, 0.85, 0))

  // Left arm hangs; the right does the pose.
  cloth.push(limb([-0.13, 0.82, 0], [-0.17, 0.55, 0.03], 0.038))
  flesh.push(new BoxGeometry(0.06, 0.07, 0.06).translate(-0.17, 0.52, 0.03))
  if (pose === 'offering') {
    cloth.push(limb([0.13, 0.82, 0], [0.16, 0.66, 0.2], 0.038))
    flesh.push(new BoxGeometry(0.075, 0.03, 0.09).translate(0.16, 0.65, 0.27))
  } else if (pose === 'toasting') {
    cloth.push(limb([0.13, 0.82, 0], [0.17, 1.0, 0.1], 0.036))
    flesh.push(new BoxGeometry(0.055, 0.06, 0.055).translate(0.17, 1.03, 0.11))
    edging.push(new CylinderGeometry(0.035, 0.012, 0.07, 5).translate(0.17, 1.1, 0.11))
  } else {
    cloth.push(limb([0.13, 0.82, 0], [0.05, 0.7, 0.15], 0.036))
    cloth.push(limb([-0.13, 0.82, 0], [-0.05, 0.7, 0.15], 0.036))
    flesh.push(new BoxGeometry(0.07, 0.06, 0.05).translate(0, 0.69, 0.17))
  }

  if (headwear === 'crown') {
    dark.push(new CylinderGeometry(0.09, 0.095, 0.08, 6).translate(0, 0.98, -0.015))
    edging.push(new CylinderGeometry(0.093, 0.085, 0.065, 5, 1, true).translate(0, 1.05, 0))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      edging.push(new ConeGeometry(0.022, 0.06, 3).translate(Math.sin(a) * 0.088, 1.11, Math.cos(a) * 0.088))
    }
    dark.push(new BoxGeometry(0.11, 0.09, 0.02).translate(0, 0.86, 0.075))
  } else if (headwear === 'cap') {
    dark.push(new CylinderGeometry(0.075, 0.098, 0.07, 6).translate(0, 1.0, -0.01))
    edging.push(new ConeGeometry(0.06, 0.12, 4).rotateZ(-0.5).translate(0.06, 1.07, -0.02))
  } else {
    dark.push(new CylinderGeometry(0.083, 0.094, 0.085, 6).translate(0, 0.985, -0.018))
  }

  const parts: [string, BufferGeometry[], number][] = [[robe, cloth, 0.05], [trim, edging, 0.25], [skin, flesh, 0.1], [hair, dark, 0]]
  return parts.map(([color, geos, emission]) => {
    const geometry = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)))!.rotateY(yaw)
    for (const g of geos) g.dispose()
    geometry.computeVertexNormals()
    return { geometry, color, emission, position: [0, 0, 0], psx: true }
  })
}
