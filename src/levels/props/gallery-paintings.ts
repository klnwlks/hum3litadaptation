import { ExtrudeGeometry, Path, PlaneGeometry, Shape } from 'three'
import type { Side, Thing, Vec } from '../../engine/types'
import { photo } from '../room'

const yawByFace: Record<Side, number> = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }
const RAIL = 0.075
const BEVEL = 0.015

// The mount is the center of a wall face in world coordinates, not a tile or footprint.
function hang(name: string, face: Side, mount: Vec, centerHeight: number, width: number, height: number): Thing {
  const yaw = yawByFace[face]
  const x = Math.sin(yaw), z = Math.cos(yaw)
  const rectangle = (path: Path, halfWidth: number, halfHeight: number) => {
    path.moveTo(-halfWidth, -halfHeight)
    path.lineTo(-halfWidth, halfHeight)
    path.lineTo(halfWidth, halfHeight)
    path.lineTo(halfWidth, -halfHeight)
    path.closePath()
  }
  const shape = new Shape(), hole = new Path()
  rectangle(shape, width / 2 + RAIL, height / 2 + RAIL)
  rectangle(hole, width / 2, height / 2)
  shape.holes.push(hole)
  const frame = new ExtrudeGeometry(shape, { depth: 0.065, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 1 })
  const inset = 0.035
  return {
    id: `painting_${name}`,
    at: { x: mount.x + x * 0.02 - 0.5, y: mount.y + z * 0.02 - 0.5 },
    elevation: centerHeight,
    solid: false,
    lines: [],
    color: '#8e6138',
    model: [
      { geometry: frame, position: [0, 0, 0], rotation: [0, yaw, 0], color: '#986735', psx: true },
      { geometry: new PlaneGeometry(width + 0.025, height + 0.025), position: [x * inset, 0, z * inset],
        rotation: [0, yaw, 0], color: '#342520', image: photo(`painting-${name}`), psx: true },
    ],
  }
}

export const galleryPaintings = [
  // Two large pieces and a smaller side piece on the north wall, with the song between them.
  hang('red', 's', { x: 3.20, y: 1 }, 1.01, 3.15, 1.28),
  hang('violet', 's', { x: 12.95, y: 1 }, 1.07, 2.35, 1.39),
  hang('ash', 's', { x: 16.05, y: 1 }, 0.84, 1.56, 0.81),
  hang('ochre', 'w', { x: 18, y: 3.38 }, 0.94, 1.38, 1.30),
  hang('cyan', 'e', { x: 13, y: 13.72 }, 0.99, 1.34, 1.25),
  // In the entry hall, a panorama across the end wall and two different silhouettes on the sides.
  hang('blue', 'n', { x: 11.18, y: 22 }, 0.98, 3.60, 1.18),
  hang('green', 'w', { x: 18, y: 18.56 }, 1.03, 1.07, 1.53),
  hang('rust', 'e', { x: 7, y: 18.91 }, 0.91, 2.72, 0.99),
]
