import { BoxGeometry, CylinderGeometry, DodecahedronGeometry, TorusGeometry } from 'three'
import type { ModelPart } from '../../engine/types'
import { ph, type Piece } from '../room'

const block = (color: string, x: number, y: number, z: number, w: number, h: number, d: number): ModelPart =>
  ({ color, position: [x, y, z], geometry: new BoxGeometry(w, h, d) })

export function camp(who: string, sagged: boolean): Piece {
  const ridge = sagged ? 0.78 : 1.18
  const eave = 0.15
  const halfWidth = 0.77
  const slope = Math.atan2(ridge - eave, halfWidth)
  const width = Math.hypot(ridge - eave, halfWidth)
  const model: ModelPart[] = [
    block('#514635', 0, 0.04, -0.19, 1.36, 0.08, 1.44),
    block('#7d6550', -0.04, 0.11, 0.08, 0.53, 0.13, 0.99),
    block('#9c8769', -0.04, 0.18, 0.46, 0.54, 0.14, 0.21),
    block('#695241', 0.62, 0.2, 0.83, 0.43, 0.4, 0.29),
    block('#a08058', 0.62, 0.405, 0.83, 0.44, 0.04, 0.30),
    block('#977950', 0, ridge, -0.18, 0.075, 0.075, 1.72),
  ]
  for (const side of [-1, 1]) {
    const roof = block(sagged ? '#626653' : '#8c7e60', side * halfWidth / 2, (ridge + eave) / 2, -0.23, width, 0.047, 1.35)
    roof.rotation = [0, 0, -side * slope]
    model.push(roof, {
      ...block('#a89a78', roof.position[0], roof.position[1] + 0.03, 0.43, width, 0.038, 0.065),
      rotation: roof.rotation,
    })
    // Bare front rafters leave the bedroll visible from the trail.
    model.push({ ...roof, color: '#927450', position: [roof.position[0], roof.position[1] - 0.035, 0.62], geometry: new BoxGeometry(width, 0.058, 0.055) })
  }
  return { color: '#8c7e60', model, lines: [ph('prince', `${who} abandoned camp`)] }
}

const ash = new CylinderGeometry(0.34, 0.36, 0.028, 10)
const stone = new DodecahedronGeometry(1).scale(0.115, 0.072, 0.091)
const log = new CylinderGeometry(0.045, 0.056, 0.47, 6).rotateZ(Math.PI / 2)
const pot = new CylinderGeometry(0.095, 0.073, 0.11, 7)
const rim = new TorusGeometry(0.085, 0.012, 4, 8).rotateX(Math.PI / 2)

export const firepit: Piece = {
  color: '#3b3531',
  model: [
    { color: '#433b37', geometry: ash, position: [0, 0.022, 0] },
    ...Array.from({ length: 9 }, (_, i): ModelPart => {
      const angle = i * Math.PI * 2 / 9
      const radius = 0.33 + (i % 3) * 0.019
      return { color: ['#75776f', '#555851', '#68655a'][i % 3], geometry: stone,
        position: [Math.cos(angle) * radius, 0.069, Math.sin(angle) * radius], rotation: [0, -angle + 0.7, i % 2 ? 0 : 0.23] }
    }),
    { color: '#292624', geometry: log, position: [0.01, 0.074, 0.01], rotation: [0, 0.50, 0] },
    { color: '#3b322c', geometry: log, position: [-0.04, 0.126, 0.04], rotation: [0, -0.73, 0.12] },
    { color: '#656865', geometry: pot, position: [0.34, 0.06, 0.34] },
    { color: '#85877e', geometry: rim, position: [0.34, 0.121, 0.34] },
  ],
  lines: [ph('prince', 'cold ash, charred wood, and a cooking pot left behind')],
}
