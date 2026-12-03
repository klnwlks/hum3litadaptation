export type Anchor = 'tree' | 'wound' | 'cage'

export interface Form {
  id: string
  songIndex: number
  colorNote: string
  lethargyPerTick: number
  visualQuality: 'high' | 'turning' | 'degraded'
  // What the song is actually about, as opposed to what the prince hears in it.
  grammarTag: string
  // Assumption: the recurring object of the song room.
  anchor: Anchor
}

const quality = (n: number) => (n <= 3 ? 'high' : n === 4 ? 'turning' : 'degraded')
const anchor = (n: number): Anchor => (n <= 3 ? 'tree' : n === 4 ? 'wound' : 'cage')

const COLOR_NOTES = [
  'shallow sea: pale green-blue, low sun',
  'spring asters: violet and white',
  'sheer splendor: every color at once, none held',
  'bruise: yellow-green going to blue, the color of a wound healing',
  'dusk: rose and dust, the light outside a lit window',
  'ripeness: calamansi yellow',
  'gold: the cage',
]
const GRAMMAR_TAGS = [
  'a tidal lullaby for the watchers: rest, and be carried',
  'the mountain waking in spring: a song for the ones who stand and wait',
  'a song for its own sake: colors made because she can make them',
  'a lullaby for the newest stones, his brothers, sung while she looks at him',
  'return and renewal, sung toward the dead from outside the window',
  'harvest: what ripens is hers before it is his tool',
  'the cycle closing: a century of peace, sung from inside the bars',
]

export const forms: Form[] = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
  id: `form_0${n}`,
  songIndex: n,
  colorNote: COLOR_NOTES[n - 1],
  lethargyPerTick: 4, // TUNE
  visualQuality: quality(n),
  grammarTag: GRAMMAR_TAGS[n - 1],
  anchor: anchor(n),
}))
