import { BoxGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ModelPart, Thing, Trigger, Vec } from '../../engine/types'
import { inc, num } from '../../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { card, FLASHLIGHT, line, photo, footsteps } from '../room'
import { falseWindow, morningSkybox } from '../props/false-windows'
import { bareBranch, gardenGate, looseNet, standingMirror } from '../props/room-accents'
import { gardenLantern, litFixture } from '../props/room-fixtures'
import { calamansiPile, feather, gardenShears, overgrownChair, steelKnife, wateringCan } from '../props/scenery'

const CEILING_HEIGHT = 2.1
const lanterns = [
  { x: 8.5, y: 11.85, color: '#f5cb91' },
  { x: 2.6, y: 8, color: '#d9e9c0' },
  { x: 11.7, y: 7.4, color: '#efd4a0' },
  { x: 7, y: 2.55, color: '#efd4a0' },
].map(({ x, y, color }, i) => litFixture(`garden_lantern_${i + 1}`, { x, y }, CEILING_HEIGHT,
  { color, intensity: 0.92, radius: 4.1, flicker: 0.06 }, gardenLantern))
const WALL = { color: '#7a6a5a', solid: true, image: photo('wallpaper') }
const windows = ([[{ x: 0, y: 7 }, 'e'], [{ x: 16, y: 11 }, 'w']] as const).flatMap(([tile, face]) => falseWindow({
  id: `garden_false_window_${face}`, tile, tiles: 2, face,
  sill: 0.5, head: 1.72, ceiling: CEILING_HEIGHT, wall: WALL, trim: '#7f7e68', glow: '#e9f3d2',
}))

// The garden runs north: each doorway grows shut once he is two rows past it.
const MAP = [
  '#################',
  '#===M=====H=====#',
  '#===============#',
  '#==PP==k===G====#',
  '#===============#',
  '########O########',
  '#===============#',
  'w==W====f====PP=#',
  'w===============#',
  '#====PP======C==#',
  '###O#############',
  '#===============w',
  '#===PP=====PP===w',
  '#=======@=======#',
  '#################',
]
const key = (v: Vec) => `${v.x},${v.y}`
const cells = MAP.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '#' || ch === 'w' ? [] : [{ x, y }])))
const doors = cells.filter((c) => MAP[c.y][c.x] === 'O')
const birdTile = cells.find(({ x, y }) => MAP[y][x] === 'H')!
const paleTile = cells.find(({ x, y }) => MAP[y][x] === 'f')!
const adarna = { x: birdTile.x + 0.5, y: birdTile.y + 0.5 }
// The unrotated blossom leans north (-Z); Three's positive Y rotation turns it west.
const towardAdarna = (x: number, z: number) => Math.atan2(x - adarna.x, z - adarna.y)

type XYZ = [number, number, number]
const oval = new SphereGeometry(1, 6, 4)
const lobe = ([x, y, z]: XYZ, [w, h, d]: XYZ, yaw = 0, pitch = 0) =>
  oval.clone().scale(w, h, d).rotateY(yaw).rotateX(pitch).translate(x, y, z)
const curve = (points: XYZ[]) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)))

// Bake each color once. Every tile in the trail shares the same two meshes.
function part(color: string, shapes: BufferGeometry[], emission = 0): ModelPart {
  const geometry = mergeGeometries(shapes)
  for (const shape of shapes) shape.dispose()
  return { color, geometry, position: [0, 0, 0], emission }
}

function asters(flowers: XYZ[], center: Vec, kind: 'bed' | 'trail' | 'pale' = 'bed'): ModelPart[] {
  const greens: BufferGeometry[] = []
  const petals: BufferGeometry[] = []
  const centers: BufferGeometry[] = []
  flowers.forEach(([x, h, z], i) => {
    const bend = h * 0.36
    const yaw = kind === 'trail' ? 0 : towardAdarna(center.x + x, center.y + z)
    const tipX = x - Math.sin(yaw) * bend
    const tipZ = z - Math.cos(yaw) * bend
    greens.push(
      new TubeGeometry(curve([[x, 0, z], [x, h * 0.53, z], [tipX, h, tipZ]]), 4, kind === 'trail' ? 0.012 : 0.017, 4),
      lobe([x + (i % 2 ? -1 : 1) * h * 0.17, h * 0.48, z], [h * 0.25, 0.017, h * 0.075], i * 1.8),
    )
    const head = (geometry: BufferGeometry) => geometry.rotateX(-0.72).rotateY(yaw).translate(tipX, h, tipZ)
    const r = 0.034 + h * 0.12
    for (let j = 0; j < 8; j++) {
      const a = (j + i * 0.23) * Math.PI / 4
      petals.push(head(lobe([Math.cos(a) * r, 0, Math.sin(a) * r], [r * 0.74, 0.014, r * 0.28], -a)))
    }
    centers.push(head(lobe([0, 0.014, 0], [r * 0.48, 0.018, r * 0.48])))
  })
  return kind === 'trail'
    ? [part('#627c49', greens), part('#efacce', [...petals, ...centers], 0.24)]
    : [part('#587043', greens), part(kind === 'pale' ? '#efdac4' : '#c47da6', petals, 0.16), part('#d9b47d', centers, 0.14)]
}

const bed: XYZ[] = [[-0.78, 0.31, 0.1], [-0.61, 0.49, -0.23], [-0.42, 0.57, 0.23], [-0.21, 0.39, 0.05],
  [0.04, 0.65, -0.08], [0.28, 0.42, -0.26], [0.4, 0.54, 0.23], [0.61, 0.4, -0.17], [0.76, 0.33, 0.19]]
const trail = asters([[0, 0.25, 0]], adarna, 'trail')

// The closed doorway is a tangle with depth, not a billboard across the opening.
const overgrowth = (() => {
  const stems: BufferGeometry[] = []
  const leaves: BufferGeometry[] = []
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? -1 : 1
    const z = (i - 3) * 0.061
    const vine = curve([[(i - 3) * 0.15, 0, z], [-side * 0.28 + Math.sin(i * 2.1) * 0.13, 0.45 + i * 0.04, z - 0.07],
      [side * 0.26 + Math.cos(i * 1.9) * 0.14, 1.15 + i * 0.045, z + 0.11], [Math.cos(i * 2.6) * 0.43, CEILING_HEIGHT, z]])
    stems.push(new TubeGeometry(vine, 12, 0.034 + i * 0.003, 5))
    for (let j = 1; j <= 8; j++) {
      const p = vine.getPoint((j + (i % 3) * 0.27) / 9)
      leaves.push(lobe([p.x + (j % 2 ? side : -side) * 0.08, p.y, p.z],
        [0.17, 0.024, 0.068], i + j, (j % 2 ? 1 : -1) * 0.7))
    }
  }
  return [part('#525742', stems), part('#637449', leaves)]
})()

// An amber vine wall, a cold potting corner, then the canopy around her perch.
const entryTrellis = (() => {
  const timber = [-1.65, -1.1, -0.55, 0, 0.55, 1.1, 1.65]
    .map((x) => new BoxGeometry(0.055, 1.8, 0.08).translate(x, 0.9, 0))
  for (const y of [0.21, 0.63, 1.05, 1.47, 1.79])
    timber.push(new BoxGeometry(3.36, 0.047, 0.075).translate(0, y, 0.037))
  const vines: BufferGeometry[] = []
  const leaves: BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.62
    const vine = curve([[x, 0, 0.12], [x + Math.cos(i * 2.3) * 0.32, 0.43, 0.16],
      [x + Math.sin(i * 1.8 + 1) * 0.36, 0.98 + i * 0.06, 0.16],
      [x + Math.cos(i * 1.6) * 0.39, 1.42 + i * 0.05, 0.11], [x + Math.sin(i * 3.8) * 0.47, 1.83, 0.09]])
    vines.push(new TubeGeometry(vine, 12, 0.024, 5))
    for (let j = 1; j < 10; j++) {
      const p = vine.getPoint(j / 10)
      const sign = (j + i) % 2 ? 1 : -1
      const length = 0.105 + 0.065 * Math.abs(Math.sin(j * 1.2 + i))
      leaves.push(lobe([p.x + sign * length * 0.52, p.y + 0.03, p.z],
        [length, 0.024, length * 0.43], i * 0.4 + j * 1.15, sign * 0.93))
    }
  }
  return [part('#6f503b', timber), part('#4f6041', vines), part('#718250', leaves)]
})()

const pottingCorner = (() => {
  const pots: BufferGeometry[] = []
  const interiors: BufferGeometry[] = []
  for (const [x, h, z] of [[0, 0.44, 0], [0.25, 0.23, 0.5], [-0.1, 0.34, -0.48]]) {
    const profile = [[0, 0], [h * 0.35, 0], [h * 0.5, h * 0.88], [h * 0.56, h * 0.88],
      [h * 0.56, h], [h * 0.46, h], [h * 0.45, h * 0.8]]
    pots.push(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 10).translate(x, 0, z))
    interiors.push(
      new CylinderGeometry(h * 0.45, h * 0.45, 0.025, 10).translate(x, h * 0.81, z),
      new CylinderGeometry(h * 0.485, h * 0.474, h * 0.065, 10).translate(x, h * 0.75, z),
    )
  }
  return [part('#955c49', pots), part('#63483a', interiors)]
})()

const canopy = (() => {
  const wood: BufferGeometry[] = []
  const leaves: BufferGeometry[] = []
  const blossoms: BufferGeometry[] = []
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 0.18
    const arch = curve([[-1.06, 0, z], [-1.01, 1.16, z], [-0.57, 1.74, z], [0.06, 1.94, z],
      [0.76, 1.64, z], [1.1, 0.92, z], [1.13, 0, z]])
    wood.push(new TubeGeometry(arch, 20, 0.055 - i * 0.008, 6))
    for (let j = 1; j < 21; j++) {
      const p = arch.getPoint((j + i * 0.24) / 22)
      leaves.push(lobe([p.x + Math.sin(j * 2.3) * 0.15, p.y, p.z + 0.07], [0.16, 0.035, 0.074], j * 1.7, j * 0.83))
      if ((j + i) % 3 === 0) blossoms.push(lobe([p.x, p.y - 0.054, p.z + 0.14], [0.064, 0.043, 0.062]))
    }
  }
  return [part('#5b5340', wood), part('#65764a', leaves), part('#d892b7', blossoms, 0.23)]
})()

// Violet and white, perched in profile so her gaze passes across the room.
const springAdarna = [
  part('#625044', [new TubeGeometry(curve([[-1.02, 0.66, -0.13], [-0.59, 0.74, 0.01],
    [-0.13, 0.76, 0.06], [0.35, 0.82, 0.02]]), 9, 0.038, 6)]),
  part('#9876ce', [
    lobe([0, 0.97, 0.075], [0.255, 0.17, 0.145]),
    lobe([0.17, 1.095, 0.075], [0.124, 0.152, 0.106]),
    ...[0, 1, 2].map((i) => oval.clone().scale(0.26 - i * 0.027, 0.037, 0.035)
      .rotateZ(0.36 + i * 0.15).translate(-0.33 - i * 0.064, 0.815 - i * 0.056, 0.071 + i * 0.038)),
  ], 0.22),
  part('#f3deeb', [
    lobe([0.205, 1.185, 0.077], [0.109, 0.105, 0.095]),
    oval.clone().scale(0.176, 0.075, 0.051).rotateZ(0.34).translate(-0.04, 0.974, 0.19),
    ...[0, 1, 2].map((i) => oval.clone().scale(0.071 - i * 0.009, 0.024, 0.023)
      .rotateZ(-0.84 - i * 0.14).translate(0.145 - i * 0.044, 1.293 - i * 0.014, 0.08)),
  ], 0.25),
  part('#e0af84', [
    new ConeGeometry(0.038, 0.102, 5).rotateZ(-Math.PI / 2).translate(0.338, 1.184, 0.077),
    ...[-0.045, 0.055].map((x) => new CylinderGeometry(0.014, 0.015, 0.11, 5).translate(x, 0.824, 0.092)),
  ], 0.12),
  part('#362638', [
    lobe([0.244, 1.214, 0.153], [0.024, 0.022, 0.017]),
    lobe([0.244, 1.214, 0.001], [0.024, 0.022, 0.017]),
  ]),
]

const dressing: Thing[] = [
  { id: 'garden_entry_trellis', at: { x: 8, y: 10.65 }, model: entryTrellis, color: '#718250', solid: false, lines: [] },
  { id: 'garden_potting_corner', at: { x: 0.86, y: 7.91 }, model: pottingCorner, color: '#ad6e50', solid: false, lines: [] },
  { id: 'garden_adarna_canopy', at: { x: adarna.x - 0.5, y: adarna.y - 0.65 }, model: canopy, color: '#65764a', solid: false, lines: [] },
]

// Each step blooms flowers on the tile he just left.
const blooms = cells.map(
  (c): Thing => ({
    id: `e_bloom_${c.x}_${c.y}`,
    at: c,
    height: 0.1,
    solid: false,
    color: '#efacce',
    model: trail.map((p) => ({ ...p, rotation: [0, towardAdarna(c.x + 0.5, c.y + 0.5), 0] })),
    shown: (s) => s.flags[`bloom:${key(c)}`] === true,
    lines: [],
  }),
)
const steps = cells.map(
  (c): Trigger => ({
    at: c,
    enter: (ctx) => {
      const last = ctx.state.flags.garden_trail
      if (typeof last === 'string' && last !== key(c)) ctx.set(`bloom:${last}`, true)
      ctx.set('garden_trail', key(c))
      for (const d of doors) if (c.y <= d.y - 2) ctx.set(`seal:${key(d)}`, true)
    },
  }),
)

// Song 2, asters in early spring: the mountain waking, flowers opening. Knife: recognize it in disguise.
export const garden = songRoom({
  n: 2,
  name: 'The Garden',
  view: '3d',
  ambience: { src: '/sounds/garden.ogg', volume: 0.6 },
  tiles: {
    '=': { color: '#6a5038', image: photo('floorboards'), step: footsteps('wood') },
    '#': WALL,
    w: { ...WALL, wall: false },
  },
  // Weak lanterns in the dark house. Her pink light still dominates the flowers.
  effects: { bloom: 0.6, desaturate: -0.25, dither: 0.4, tint: { color: '#ff90c0', amount: 0.14 } },
  ceiling: { height: CEILING_HEIGHT, color: '#746d60', image: photo('plaster') },
  skybox: morningSkybox,
  lighting: { ambient: 0.16, player: { ...FLASHLIGHT, radius: 7 } },
  map: MAP,
  legend: {
    O: {
      id: 'e_overgrowth',
      tile: '=',
      color: '#3a6a3a',
      height: CEILING_HEIGHT,
      model: overgrowth,
      lines: [line('prince', 'The way I came is grown over. Good. No one need follow me in.')],
      wrap: (t) => ({ ...t, shown: (s) => s.flags[`seal:${key(t.at)}`] === true }),
    },
    P: {
      tile: '=', color: '#c47da6', height: 0.65,
      wrap: (t) => ({ ...t, model: asters(bed, { x: t.at.x + 1, y: t.at.y + 0.5 }) }),
      lines: [line('prince', 'Asters push up through the floorboards. Every head is turned toward her.')],
    },
    H: her(2, [line('song', '♪ small bright notes opening one by one, like a mountain waking ♪'), line('song', '♪ the petals turn to follow it, away from the door ♪')], {
      tile: '=',
      image: undefined, model: springAdarna, elevation: 0, height: 1.2,
      light: { color: '#ffa0c8', intensity: 1.65, radius: 5.5 },
    }),
    k: twin(
      {
        id: 'e_shears',
        tile: '=',
        color: '#8a8a70',
        height: 0.1,
        model: gardenShears,
        shown: (s) => !knifeFound(2)(s),
        lines: [
          {
            ...line('prince', 'Garden shears lie among the flowers.'),
            choices: [
              { text: 'Trim a few stems', lines: [line('prince', 'The cut stems are open again by the time I turn. They grow back.')] },
              { text: 'Turn the blades to the light', lines: [line('prince', 'Not shears. A knife, one blade, long. I will keep it. It is for my own arm.')], after: findKnife(2) },
            ],
          },
        ],
      },
      { color: '#b0b0c0', model: steelKnife, lines: [line('prince', 'The knife, steel, with grass on it.')] },
    ),
    W: twin(
      { id: 'e_watering_can', tile: '=', color: '#5a7a8a', height: 0.4, model: wateringCan, lines: [line('prince', 'A watering can. The garden has been dry a long time. I will not use it.')] },
      { color: '#6a9a2a', model: calamansiPile, lines: (s) => [line('prince', `The calamansi. ${num(s, 'calamansi')} left.`)] },
    ),
    f: twin(
      { id: 'e_flower', tile: '=', color: '#efdac4', height: 0.34,
        model: asters([[0, 0.34, 0]], { x: paleTile.x + 0.5, y: paleTile.y + 0.5 }, 'pale'),
        lines: [line('prince', 'One flower, paler than the rest. I pick it for the king.')] },
      { color: '#a0a0a0', model: feather, lines: [line('prince', 'A feather, off her branch. I put it in my coat.')] },
      'feather',
    ),
    M: twin(
      {
        id: 'e_mirror',
        tile: '=',
        color: '#8a9aa0',
        height: 1.2,
        model: standingMirror,
        lines: [line('prince', 'My reflection. Tidy, tired, awake.'), { ...line('prince', 'Behind my shoulder, a woman. Gone. Nerves.'), image: card('bride flicker') }],
        after: (ctx) => inc(ctx, 'bride_flickers'),
      },
      { color: '#3a3020', model: bareBranch, lines: [line('prince', 'No glass. A bare branch, and no leaves on it.')] },
    ),
    G: twin(
      { id: 'e_gate_latch', tile: '=', color: '#5a4a3a', height: 0.8, model: gardenGate, lines: [line('prince', 'A garden gate. The latch is stiff. I work it loose, and the gate swings easy.')] },
      { color: '#6a6a6a', model: looseNet, lines: [line('prince', 'A net, rusted at the knots, hung across the gate. I am setting it.')] },
      'net',
    ),
    C: {
      id: 'e_overgrown_chair', tile: '=', color: '#4a5a3a', height: 0.6, model: overgrownChair,
      lines: [{ ...line('prince', 'A chair, grown through with vine. The seat looks soft.'), choices: [rest('Sit down, only for a minute')] }],
    },
  },
  things: [...blooms, ...lanterns, ...windows, ...dressing],
  triggers: steps,
})
