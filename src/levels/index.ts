import type { Level } from '../engine/types'
import { cage } from './songs/cage'
import { childhood } from './songs/childhood'
import { capture, legend, stone } from './endings'
import { gallery } from './songs/gallery'
import { garden } from './songs/garden'
import { orchard } from './songs/orchard'
import { palace } from './songs/palace'
import { sample } from './sample'
import { shore } from './songs/shore'
import { ascentA, ascentB, foot, title } from './tabor/approach'
import { tree } from './tabor/tree'

export const levels: Record<string, Level> = Object.fromEntries(
  [sample, title, foot, ascentA, ascentB, tree, shore, garden, gallery, childhood, palace, orchard, cage, capture, legend, stone].map((l) => [l.id, l]),
)
