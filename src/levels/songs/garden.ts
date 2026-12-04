import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ModelPart, Thing, Trigger, Vec } from '../../engine/types'
import { inc, num } from '../../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { card, FLASHLIGHT, line, photo, footsteps } from '../room'
import { falseWindow, morningSkybox } from '../props/false-windows'
import { bareBranch, gardenGate, looseNet, standingMirror } from '../props/room-accents'
import { gardenLantern, litFixture } from '../props/room-fixtures'
import { calamansiPile, feather, gardenShears, overgrownChair, paleAster, steelKnife, wateringCan } from '../props/scenery'

const CEILING_HEIGHT = 2.1
const lanterns = [{ x: 8.4, y: 12.1 }, { x: 4.2, y: 8.2 }, { x: 11.7, y: 7.4 }, { x: 7.0, y: 2.55 }]
  .map((at, i) => litFixture(`garden_lantern_${i + 1}`, at, CEILING_HEIGHT,
    { color: '#efd4a0', intensity: 0.72, radius: 3.8, flicker: 0.06 }, gardenLantern))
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

function asters(flowers: XYZ[], trail = false): ModelPart[] {
  const greens: BufferGeometry[] = []
  const petals: BufferGeometry[] = []
  const centers: BufferGeometry[] = []
  flowers.forEach(([x, h, z], i) => {
    const bend = h * 0.36
    const pitch = -0.55
    greens.push(
      new TubeGeometry(curve([[x, 0, z], [x, h * 0.53, z], [x, h, z - bend]]), 4, trail ? 0.012 : 0.017, 4),
      lobe([x + (i % 2 ? -1 : 1) * h * 0.17, h * 0.48, z], [h * 0.25, 0.017, h * 0.075], i * 1.8),
    )
    const head = (geometry: BufferGeometry) => geometry.rotateX(pitch).translate(x, h, z - bend)
    const r = 0.034 + h * 0.12
    for (let j = 0; j < 8; j++) {
      const a = (j + i * 0.23) * Math.PI / 4
      petals.push(head(lobe([Math.cos(a) * r, 0, Math.sin(a) * r], [r * 0.74, 0.014, r * 0.28], -a)))
    }
    centers.push(head(lobe([0, 0.014, 0], [r * 0.48, 0.018, r * 0.48])))
  })
  return trail
    ? [part('#627c49', greens), part('#efacce', [...petals, ...centers], 0.24)]
    : [part('#587043', greens), part('#bc769e', petals, 0.12), part('#d9b47d', centers, 0.12)]
}

const bed = asters([[-0.73, 0.32, 0.08], [-0.5, 0.55, -0.22], [-0.24, 0.44, 0.24],
  [0.04, 0.65, -0.08], [0.32, 0.38, -0.24], [0.47, 0.51, 0.21], [0.73, 0.35, -0.03]])
const trail = asters([[-0.17, 0.16, 0.11], [0.19, 0.23, -0.14]], true)

// The closed doorway is a tangle with depth, not a billboard across the opening.
const overgrowth = (() => {
  const stems: BufferGeometry[] = []
  const leaves: BufferGeometry[] = []
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? -1 : 1
    const z = (i - 3) * 0.061
    const vine = curve([[side * 0.47, 0, z], [-side * 0.29, 0.53, z - 0.09],
      [side * 0.21, 1.23, z + 0.11], [-side * 0.43, CEILING_HEIGHT, z]])
    stems.push(new TubeGeometry(vine, 12, 0.034 + i * 0.003, 5))
    for (let j = 1; j <= 8; j++) {
      const p = vine.getPoint((j + (i % 3) * 0.27) / 9)
      leaves.push(lobe([p.x + (j % 2 ? side : -side) * 0.08, p.y, p.z],
        [0.17, 0.024, 0.068], i + j, (j % 2 ? 1 : -1) * 0.7))
    }
  }
  return [part('#525742', stems), part('#637449', leaves)]
})()

// Each step blooms flowers on the tile he just left.
const blooms = cells.map(
  (c): Thing => ({
    id: `e_bloom_${c.x}_${c.y}`,
    at: c,
    height: 0.1,
    solid: false,
    color: '#efacce',
    model: trail,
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
      tile: '=', color: '#bc769e', height: 0.65, model: bed,
      lines: [line('prince', 'Asters push up through the floorboards. Every head is turned toward her.')],
    },
    H: her(2, [line('song', '♪ small bright notes opening one by one, like a mountain waking ♪'), line('song', '♪ the petals turn to follow it, away from the door ♪')], {
      tile: '=',
      light: { color: '#ffa0c8', intensity: 1.3, radius: 5 },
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
      { id: 'e_flower', tile: '=', color: '#e080a0', height: 0.2, model: paleAster, lines: [line('prince', 'One flower, paler than the rest. I pick it for the king.')] },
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
  things: [...blooms, ...lanterns, ...windows],
  triggers: steps,
})
