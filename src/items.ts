import type { Item, State } from './engine/types'
import { num } from './game/state'

const atCapture = (s: State) => s.flags.room === 'r_capture' || !!s.flags.capture_complete

// Placeholder looks and text; descriptions change by stage.
export const items: Record<string, Item> = {
  lorem: { color: '#c0a040' },
  ipsum: { color: '#40a0c0' },
  i_order: { color: '#d8d0b0', name: 'The order', desc: 'PLACEHOLDER: the king is sick; bring back her song' },
  i_rope: {
    color: '#8a6a3a',
    name: 'Rope',
    desc: (s) => (atCapture(s) ? 'PLACEHOLDER: Like the cord at a wedding.' : "PLACEHOLDER: Enchanted. It won't hurt her."),
  },
  i_net: { color: '#6a6a6a', name: 'Net', desc: (s) => (atCapture(s) ? 'PLACEHOLDER: like a veil' : 'PLACEHOLDER: the net') },
  i_cage: { color: '#a08020', name: 'Cage', desc: 'PLACEHOLDER: the golden cage' },
  i_knife: { color: '#b0b0c0', name: 'Knife', desc: 'PLACEHOLDER: the knife' },
  i_calamansi: {
    color: '#6a9a2a',
    name: (s) => `Calamansi x${num(s, 'calamansi')}`,
    desc: 'PLACEHOLDER: one for each song',
  },
  i_daringness: { color: '#000000', name: 'Daringness', desc: '' },
  i_feather: {
    color: '#a0a0a0',
    name: 'Feather',
    desc: (s) => `PLACEHOLDER: the feather, as it looks at song ${num(s, 'song_index')}`,
  },
}

// Given with the order, in s01_title.
export const EQUIPMENT = ['i_order', 'i_rope', 'i_net', 'i_cage', 'i_knife', 'i_calamansi', 'i_daringness']
