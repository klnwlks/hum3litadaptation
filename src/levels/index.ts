import type { Level } from '../engine/types'
import { cage } from './cage'
import { childhood } from './childhood'
import { capture, legend, stone } from './endings'
import { gallery } from './gallery'
import { garden } from './garden'
import { orchard } from './orchard'
import { palace } from './palace'
import { sample } from './sample'
import { shore } from './shore'
import { ascentA, ascentB, foot, title } from './tabor'
import { tree } from './tree'

export const levels: Record<string, Level> = Object.fromEntries(
  [sample, title, foot, ascentA, ascentB, tree, shore, garden, gallery, childhood, palace, orchard, cage, capture, legend, stone].map((l) => [l.id, l]),
)
