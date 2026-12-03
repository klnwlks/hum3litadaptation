import { BoxGeometry, ConeGeometry, CylinderGeometry, PlaneGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ModelPart } from '../../engine/types'
import { tex } from '../room'

type Palette = { robe: string; trim: string; skin: string; hair: string }
type Pose = 'offering' | 'toasting' | 'praising'
type Headwear = 'crown' | 'cap' | 'none'

// Transparent overlays on each part's color: folds and a hem on cloth, worn gilt, ermine, a painted face.
const robeCloth = (trim: string) => tex(`<path fill="#120a0c" opacity=".38" d="M2 0h2v13H2zM8 0h1v13H8zM12 0h2v13h-2z"/><path fill="#fff" opacity=".1" d="M5 0h1v13H5zM10 0h1v13h-1z"/><path fill="${trim}" d="M0 13h16v2H0z"/><path fill="#120a0c" opacity=".5" d="M1 13h1v1H1zm4 0h1v1H5zm4 0h1v1H9zm4 0h1v1h-1zM0 15h16v1H0z"/>`)
const gilt = tex('<path fill="#3c2410" opacity=".45" d="M0 0h16v2H0zM0 14h16v2H0zM3 5h2v6H3zm8 0h2v6h-2z"/><path fill="#fff4c8" opacity=".5" d="M1 3h5v1H1zm8 0h4v1H9z"/><path fill="#7e1420" d="M7 6h2v3H7z"/>')
const ermine = tex('<path fill="#15110f" d="M2 2h1v3H2zm8 1h1v3h-1zM5 9h1v3H5zm8 1h1v3h-1zM1 13h1v2H1z"/><path fill="#8d8476" opacity=".4" d="M0 7h16v1H0z"/>')
const face = (hair: string, beard: boolean) => tex(`<path fill="${hair}" d="M3 4h4v1H3zm6 0h4v1H9z"/><path fill="#1a1012" d="M4 6h2v2H4zm6 0h2v2h-2z"/><path fill="#5a2e22" opacity=".45" d="M7 7h2v3H7z"/>${beard
  ? `<path fill="${hair}" d="M2 9h3v2h6V9h3v4l-3 3H5l-3-3z"/><path fill="#3a1418" d="M6 12h4v1H6z"/>`
  : '<path fill="#5a2224" d="M6 12h4v1H6z"/>'}`)

// Facing +z before `yaw`; five-sided sections, box heads and painted faces keep the silhouette PS1-coarse.
export function figure({ robe, trim, skin, hair }: Palette, pose: Pose, headwear: Headwear, yaw = 0): readonly ModelPart[] {
  const cloth: BufferGeometry[] = [], edging: BufferGeometry[] = [], flesh: BufferGeometry[] = [], dark: BufferGeometry[] = []
  const fur: BufferGeometry[] = [], features: BufferGeometry[] = []
  const limb = (from: [number, number, number], to: [number, number, number], radius: number) => {
    const [x, y, z] = to.map((v, i) => v - from[i])
    return new BoxGeometry(radius * 2, Math.hypot(x, y, z), radius * 2)
      .rotateX(Math.atan2(z, Math.hypot(x, y))).rotateZ(-Math.atan2(x, y))
      .translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2)
  }

  // Long robe to the floor, a narrower chest, and a sash where they meet.
  cloth.push(new CylinderGeometry(0.15, 0.26, 0.6, 5).translate(0, 0.3, 0))
  cloth.push(new CylinderGeometry(0.11, 0.15, 0.25, 5).translate(0, 0.72, 0))
  edging.push(new CylinderGeometry(0.153, 0.158, 0.045, 5).translate(0, 0.6, 0))
  // A box head with the face painted on a card just in front of it.
  flesh.push(new BoxGeometry(0.15, 0.17, 0.15).translate(0, 0.94, 0))
  flesh.push(new BoxGeometry(0.07, 0.06, 0.07).translate(0, 0.84, 0))
  features.push(new PlaneGeometry(0.15, 0.17).translate(0, 0.94, 0.0765))

  // Left arm hangs; the right does the pose.
  cloth.push(limb([-0.13, 0.82, 0], [-0.17, 0.55, 0.03], 0.042))
  flesh.push(new BoxGeometry(0.065, 0.075, 0.065).translate(-0.17, 0.52, 0.03))
  if (pose === 'offering') {
    cloth.push(limb([0.13, 0.82, 0], [0.16, 0.66, 0.2], 0.042))
    flesh.push(new BoxGeometry(0.08, 0.035, 0.1).translate(0.16, 0.65, 0.27))
  } else if (pose === 'toasting') {
    cloth.push(limb([0.13, 0.82, 0], [0.17, 1.0, 0.1], 0.04))
    flesh.push(new BoxGeometry(0.06, 0.065, 0.06).translate(0.17, 1.03, 0.11))
    edging.push(new CylinderGeometry(0.035, 0.012, 0.07, 4).translate(0.17, 1.1, 0.11))
  } else {
    cloth.push(limb([0.13, 0.82, 0], [0.05, 0.7, 0.15], 0.04))
    cloth.push(limb([-0.13, 0.82, 0], [-0.05, 0.7, 0.15], 0.04))
    flesh.push(new BoxGeometry(0.075, 0.065, 0.055).translate(0, 0.69, 0.17))
  }

  if (headwear === 'crown') {
    // Square gilt band with four points, an ermine collar, and a cape falling to the floor behind.
    dark.push(new BoxGeometry(0.16, 0.05, 0.16).translate(0, 1.035, -0.005))
    edging.push(new CylinderGeometry(0.118, 0.11, 0.07, 4, 1, true).rotateY(Math.PI / 4).translate(0, 1.075, 0))
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2
      edging.push(new ConeGeometry(0.03, 0.08, 3).translate(Math.sin(a) * 0.083, 1.15, Math.cos(a) * 0.083))
    }
    fur.push(new CylinderGeometry(0.13, 0.19, 0.07, 5).translate(0, 0.82, -0.01))
    cloth.push(new BoxGeometry(0.4, 0.82, 0.03).rotateX(-0.2).translate(0, 0.42, -0.215))
    fur.push(new BoxGeometry(0.42, 0.05, 0.045).rotateX(-0.2).translate(0, 0.035, -0.29))
  } else if (headwear === 'cap') {
    dark.push(new BoxGeometry(0.16, 0.06, 0.16).translate(0, 1.035, -0.005))
    edging.push(new ConeGeometry(0.065, 0.13, 4).rotateZ(-0.5).translate(0.06, 1.09, -0.02))
  } else {
    dark.push(new BoxGeometry(0.165, 0.07, 0.165).translate(0, 1.03, -0.008))
    dark.push(new BoxGeometry(0.165, 0.12, 0.03).translate(0, 0.96, -0.075))
  }

  const parts: [string, BufferGeometry[], number, string?][] = [
    [robe, cloth, 0, robeCloth(trim)], [trim, edging, 0.2, gilt], [skin, flesh, 0.05], [hair, dark, 0],
    [skin, features, 0.05, face(hair, headwear === 'crown')], ['#e8e0d0', fur, 0.1, ermine],
  ]
  return parts.filter(([, geos]) => geos.length).map(([color, geos, emission, image]) => {
    const geometry = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)))!.rotateY(yaw)
    for (const g of geos) g.dispose()
    geometry.computeVertexNormals()
    return { geometry, color, emission, image, position: [0, 0, 0], psx: true }
  })
}
