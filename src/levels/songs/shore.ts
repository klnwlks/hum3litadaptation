import type { Line, ModelPart, State, Thing } from '../../engine/types'
import { tileCenter } from '../../engine/level'
import { inc, num } from '../../game/state'
import { findKnife, her, knifeFound, songRoom, twin } from './dream'
import { crumblingWatcher, eldestStatue, suitorStatues } from '../props/petrified'
import { type Piece, line, photo, footsteps, tex } from '../room'
import { beachedBoat, seashell, shoreKnife, shoreTracks, steelKnife, yawed } from '../props/scenery'

const SKY = '#b08a8c'
const DEEP = '#24405e'
const MID = '#34607e'
const SHALLOW = '#5a8c98'
const WET = '#6e604c'
// The beach is one PERIOD-wide stretch drawn three times; the player stays in the middle copy (from HOME) and is shifted
// a whole PERIOD at its ends, so the shore seems endless. The adarna is far out to sea and exists once.
const PERIOD = 30
const WIDTH = PERIOD * 3
const HOME = PERIOD
const CARE_WATCHER = { x: HOME + 15, y: 23 }
const lane = (fill: string, marks: Record<number, string> = {}) =>
  Array.from({ length: PERIOD }, (_, i) => marks[i] ?? fill).join('').repeat(3)
const DEEP_ROW = lane('"')
const WATCHERS = lane(';', { 3: 'W', 7: 'W', 11: 'V', 15: 'W', 19: 'W', 23: 'W' })
// Where the glints point: the middle of the sun sprite, as an offset from the player.
const SUN = { at: { x: 5.5, y: -25.5 }, height: 1.4, color: '#ffe0c0', follow: true }
const atSea = (s: State) => num(s, 'shore_sea') > 0

// Four frames of crests drifting and a glint wandering over `base`.
const water = (base: string, crest: string, glint: string) =>
  [0, 1, 2, 3].map((i) =>
    tex(
      `<rect width="16" height="16" fill="${base}"/><rect x="${(i * 4) % 16}" y="3" width="5" height="1" fill="${crest}"/><rect x="${(i * 4 + 9) % 16}" y="10" width="4" height="1" fill="${crest}"/><rect x="${(13 + i * 5) % 16}" y="${(6 + i * 3) % 16}" width="1" height="1" fill="${glint}"/>`,
    ),
  )
const SHALLOWS = water(SHALLOW, '#8ab8c0', '#ffe0c8')
// The surf line: water runs up the wet sand and back, edged with foam.
const SURF = [0, 1, 2, 3, 2, 1].map((i) =>
  tex(`<rect width="16" height="16" fill="${WET}"/><rect width="16" height="${3 + i * 3}" fill="${SHALLOW}"/><rect y="${3 + i * 3}" width="16" height="2" fill="#f0eee4"/>`),
)
// Every statue on the beach faces her: models face +Z, so aim each at the adarna's tile.
const ADARNA = { x: 20, y: 1 } // within a copy
const statue = (id: string, lines: Line[], model?: readonly ModelPart[]): Piece => ({
  id,
  tile: ';',
  color: '#7a7a80',
  height: 1.1,
  lines,
  wrap: (t: Thing) => ({
    ...t,
    model: yawed(model ?? suitorStatues[(t.at.x * 7 + t.at.y * 5) % suitorStatues.length], Math.atan2(Math.floor(t.at.x / PERIOD) * PERIOD + ADARNA.x - t.at.x, ADARNA.y - t.at.y)),
  }),
})

const SURF_ROW = 22

// The tide rises one row up the beach each time the horizon sends him back.
const tide = [1, 2, 3, 4].map(
  (k): Thing => ({
    id: `e_tide_${k}`,
    at: { x: 0, y: SURF_ROW + k },
    size: { x: WIDTH, y: 1 },
    height: 0.03,
    solid: false,
    color: SHALLOW,
    image: SHALLOWS,
    fps: 3,
    shown: (s) => num(s, 'shore_tide') >= k,
    lines: [],
  }),
)

// Low on the horizon, behind her; glows through the haze. It follows the player, like a sun at infinity, so it never
// nears or jumps across the sideways loop.
const sun: Thing = {
  id: 'e_sun',
  follow: true,
  at: { x: 4, y: -26 },
  size: { x: 3, y: 1 },
  elevation: 0.2,
  height: 2.4,
  solid: false,
  glow: true,
  color: '#ffc8a0',
  image: tex('<rect x="10" y="2" width="12" height="28" fill="#ffb890"/><rect x="5" y="6" width="22" height="20" fill="#ffb890"/><rect x="2" y="11" width="28" height="10" fill="#ffb890"/><rect x="11" y="8" width="10" height="16" fill="#ffe0c0"/><rect x="8" y="11" width="16" height="10" fill="#ffe0c0"/>', 32),
  lines: [],
}

// Song 1, shallow seas: a lullaby to the statues, rest like a tide. Knife: pick it up.
// No walls: the sea runs to the edge of the map and fades into the sky.
export const shore = songRoom({
  n: 1,
  name: 'The Shore',
  view: '3d',
  ambience: { src: '/sounds/shore.ogg', volume: 0.6 },
  musicFocus: { at: tileCenter(CARE_WATCHER), radius: 2.25, rate: 0.82, gain: 0.68 },
  sky: SKY,
  ceiling: { color: SKY, height: 3 },
  fog: { color: SKY, distance: 18 },
  enter: [
    'where are you..?',
    "you just blinked, and now you're all facing the sun",
    'you barely make out the thing by the horizon',
    "it's still singing",
    "it's singing to the figures",
    'you have to get out.',
  ].map((text) => line('prince', text)),
  // Rose dusk; the light is the sky's, no torch.
  effects: { wobble: 0.08, bloom: 0.9, vignette: 0.5, tint: { color: '#ffd0c8', amount: 0.1 } },
  lighting: { ambient: 0.45, ambientColor: '#ffd8d0' },
  tiles: {
    ',': { color: '#a89070', image: photo('sand'), step: footsteps('sand') },
    ';': { color: WET, image: photo('wet-sand'), step: footsteps('wet-sand') },
    '*': { color: SHALLOW, image: SURF, fps: 4, step: footsteps('wet-sand') },
    // Open water, deepening away from the beach; it mirrors the sky and glitters toward the sun.
    '-': { color: SHALLOW, water: { color: SHALLOW, sky: SKY, sun: SUN, waves: 0.6 } },
    '~': { color: MID, water: { color: MID, sky: SKY, sun: SUN } },
    '"': { color: DEEP, water: { color: DEEP, sky: SKY, sun: SUN, waves: 1.3 } },
    // The bluff behind the beach: sand with dune grass.
    '^': { color: '#9a8262', solid: true, image: photo('bluff') },
  },
  // The beach is three copies of one PERIOD-wide stretch: wider than the fog reaches on either side of the middle one.
  spawn: { x: HOME + 15, y: 26 },
  map: [
    DEEP_ROW,
    DEEP_ROW.slice(0, HOME + 20) + 'H' + DEEP_ROW.slice(HOME + 21),
    DEEP_ROW,
    DEEP_ROW,
    ...Array<string>(16).fill(lane('~')),
    lane('-', { 16: 'k' }),
    lane('-'),
    lane('*'),
    WATCHERS.slice(0, CARE_WATCHER.x) + 'C' + WATCHERS.slice(CARE_WATCHER.x + 1),
    lane(',', { 5: 'f', 20: 'B', 21: 'B' }),
    lane(',', { 11: 's' }),
    lane(','),
    lane(','),
    lane('^'),
  ],
  legend: {
    H: her(1, [], { tile: '"', shown: atSea }),
    k: twin(
      {
        id: 'e_knife_01',
        tile: '-',
        color: '#e0e0f0',
        // A blade standing in the shallows, catching the sun.
        model: shoreKnife,
        height: 0.35,
        shown: (s) => !knifeFound(1)(s),
        lines: [
          'a knife by the shore',
          'you have to stay awake',
          'you know what you must do',
          'with trembling hands you raise it to your arm',
          'you have to write a score for the song',
          'i hate that noise.',
          'you make the first line, and the warmth seeps through your arms',
          'the salt in the sea burns through your arm',
          "you can't feel it now, you're not allowed to",
          'you have to stay awake',
        ].map((text) => line('prince', text)),
        after: findKnife(1),
      },
      { color: '#b0b0c0', model: steelKnife, lines: [line('prince', 'A knife. Steel, with a wet edge. It was in the water, waiting for my hand.')] },
    ),
    W: statue('e_watcher', []),
    C: statue('e_watcher_crumbling', [], crumblingWatcher),
    V: statue('e_watcher_brother', [line('prince', 'you seem calm,'), line('prince', "why'd you give up already, brother?"), line('prince', "you're weak")], eldestStatue),
    f: twin(
      { id: 'e_footprints', tile: ',', color: '#8a7454', height: 0.02, model: shoreTracks, lines: [] },
      { color: '#5a3a20', model: shoreTracks.map((part) => ({ ...part, color: '#493323' })), lines: [line('prince', 'Boot prints, many, all ending at the roots of one tree. None come back.')] },
    ),
    B: {
      id: 'e_boat', tile: ',', color: '#6a4a2a', height: 0.5, model: beachedBoat,
      lines: ["there's a boat", 'you wonder if you could escape', 'do you want to escape?', 'you still have a beast to capture'].map((text) => line('prince', text)),
    },
    s: twin(
      { id: 'e_shell', tile: ',', color: '#e0d0c0', height: 0.1, model: seashell, lines: [] },
      { color: '#e0d0c0', lines: [line('song', '♪ clear for a moment: one long falling note, then the water closes over it ♪')] },
    ),
  },
  things: [sun, ...tide],
  // Walking toward the horizon returns him to the beach, facing the other way.
  triggers: [
    // The beach repeats every PERIOD tiles, so stepping out of the middle copy lands him in the same spot of the next:
    // the shore never seems to end. The strips sit outside the copy; he lands just clear of the far one.
    { at: { x: HOME - 2, y: 14 }, size: { x: 2, y: 15 }, enter: (ctx) => ctx.shift({ x: PERIOD, y: 0 }) },
    { at: { x: HOME + PERIOD, y: 14 }, size: { x: 2, y: 15 }, enter: (ctx) => ctx.shift({ x: -PERIOD, y: 0 }) },
    // The adarna exists once, so she only appears out at sea, where the beach strips don't reach.
    { at: { x: 0, y: 0 }, size: { x: WIDTH, y: 14 }, enter: (ctx) => ctx.set('shore_sea', 1) },
    { at: { x: 0, y: 14 }, size: { x: WIDTH, y: 15 }, enter: (ctx) => ctx.set('shore_sea', 0) },
    // Near the adarna he is sent back to the beach, facing the other way.
    {
      at: { x: 0, y: 0 },
      size: { x: WIDTH, y: 4 },
      enter: (ctx) => {
        ctx.flash('#000000')
        ctx.shift({ x: 0, y: 22 }, Math.PI)
        ctx.set('shore_sea', 0)
        inc(ctx, 'shore_tide', 1, 4)
      },
    },
  ],
})
