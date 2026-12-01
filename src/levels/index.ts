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
import { songRooms, tree } from './songs'
import { ascentA, ascentB, foot, title } from './tabor'

export const levels: Record<string, Level> = Object.fromEntries(
  [sample, title, foot, ascentA, ascentB, tree, shore, garden, gallery, childhood, palace, orchard, cage, ...songRooms, capture, legend, stone].map((l) => [l.id, l]),
)
