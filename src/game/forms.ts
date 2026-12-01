export type Anchor = 'tree' | 'wound' | 'cage'

export interface Form {
  id: string
  songIndex: number
  colorNote: string
  motifRef: string
  // Falls back to a gray card labeled with the form id.
  morphRef: string
  lethargyPerTick: number
  visualQuality: 'high' | 'turning' | 'degraded'
  grammarTag: string
  // Only on form_07: the cage.
  frozenFrameRef?: string
  // Assumption: the recurring object of the song room.
  anchor: Anchor
}

const quality = (n: number) => (n <= 3 ? 'high' : n === 4 ? 'turning' : 'degraded')
const anchor = (n: number): Anchor => (n <= 3 ? 'tree' : n === 4 ? 'wound' : 'cage')

export const forms: Form[] = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
  id: `form_0${n}`,
  songIndex: n,
  colorNote: n === 1 ? 'PLACEHOLDER: shallow sea' : 'PLACEHOLDER: color',
  motifRef: 'PLACEHOLDER_AUDIO',
  morphRef: 'PLACEHOLDER_VIDEO',
  lethargyPerTick: 4, // TUNE
  visualQuality: quality(n),
  grammarTag: 'PLACEHOLDER: what the song is actually about (lullaby, season)',
  frozenFrameRef: n === 7 ? 'PLACEHOLDER_IMAGE' : undefined,
  anchor: anchor(n),
}))
