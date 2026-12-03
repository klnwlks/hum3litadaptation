import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Light, ModelPart, Thing, Vec } from '../../engine/types'

function part(color: string, geos: BufferGeometry[], emission?: number): ModelPart {
  const geometry = mergeGeometries(geos)!
  for (const geo of geos) geo.dispose()
  return { geometry, position: [0, 0, 0], color, emission, psx: true }
}

export function litFixture(id: string, center: Vec, elevation: number, light: Light, model: readonly ModelPart[]): Thing {
  return { id, at: { x: center.x - 0.5, y: center.y - 0.5 }, elevation, light, model, color: model[0].color, solid: false, lines: [] }
}

function makeChandelier(): readonly ModelPart[] {
  const brass = [
    new CylinderGeometry(0.13, 0.07, 0.09, 8).translate(0, -0.045, 0),
    new CylinderGeometry(0.025, 0.035, 0.43, 6).translate(0, -0.26, 0),
    new TorusGeometry(0.39, 0.034, 4, 8).rotateX(Math.PI / 2).translate(0, -0.47, 0),
    new BoxGeometry(0.80, 0.043, 0.048).translate(0, -0.47, 0),
    new BoxGeometry(0.048, 0.043, 0.80).translate(0, -0.47, 0),
    new ConeGeometry(0.09, 0.12, 6).rotateX(Math.PI).translate(0, -0.52, 0),
  ]
  const wax: BufferGeometry[] = [], flames: BufferGeometry[] = []
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4, x = 0.39 * Math.cos(angle), z = 0.39 * Math.sin(angle)
    const height = i % 2 === 0 ? 0.14 : 0.09
    brass.push(new CylinderGeometry(0.068, 0.045, 0.035, 6).translate(x, -0.43, z))
    wax.push(new CylinderGeometry(0.038, 0.043, height, 6).translate(x, -0.41 + height / 2, z))
    flames.push(new ConeGeometry(0.036, 0.092, 5).translate(x, -0.364 + height, z))
  }
  return [part('#a87736', brass), part('#ddc28c', wax, 0.14), part('#ffd19a', flames, 2.25)]
}

export const chandelier = makeChandelier()

export const bedsideLamp = [
  part('#654731', [
    new BoxGeometry(0.5, 0.07, 0.46).translate(0, 0.41, 0),
    new BoxGeometry(0.41, 0.36, 0.35).translate(0, 0.22, 0),
    new BoxGeometry(0.45, 0.055, 0.38).translate(0, 0.04, 0),
  ]),
  part('#8c6140', [
    new CylinderGeometry(0.085, 0.124, 0.035, 8).translate(0, 0.47, 0),
    new CylinderGeometry(0.028, 0.044, 0.22, 6).translate(0, 0.57, 0),
  ]),
  part('#deb585', [new CylinderGeometry(0.095, 0.175, 0.20, 8).translate(0, 0.71, 0)], 0.58),
]

export const gardenLantern = [
  part('#4b4a38', [
    new CylinderGeometry(0.031, 0.031, 0.20, 6).translate(0, -0.10, 0),
    new CylinderGeometry(0.085, 0.17, 0.085, 6).translate(0, -0.235, 0),
    new CylinderGeometry(0.145, 0.10, 0.04, 6).translate(0, -0.43, 0),
  ]),
  part('#b5a773', [new CylinderGeometry(0.118, 0.105, 0.17, 6).translate(0, -0.342, 0)], 0.53),
]
