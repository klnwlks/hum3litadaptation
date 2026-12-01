import type { Level } from '../engine/types'
import { capture, legend, stone } from './endings'
import { sample } from './sample'
import { songRooms, tree } from './songs'
import { ascentA, ascentB, foot, title } from './tabor'

export const levels: Record<string, Level> = Object.fromEntries(
  [sample, title, foot, ascentA, ascentB, tree, ...songRooms, capture, legend, stone].map((l) => [l.id, l]),
)
