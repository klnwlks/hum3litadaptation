import type { Level } from '../engine/types'
import { capture, legend, stone } from './endings'
import { gallery } from './gallery'
import { garden } from './garden'
import { sample } from './sample'
import { shore } from './shore'
import { songRooms, tree } from './songs'
import { ascentA, ascentB, foot, title } from './tabor'

export const levels: Record<string, Level> = Object.fromEntries(
  [sample, title, foot, ascentA, ascentB, tree, shore, garden, gallery, ...songRooms, capture, legend, stone].map((l) => [l.id, l]),
)
