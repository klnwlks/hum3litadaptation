import type { Item } from './engine/types'

// Placeholder looks. Staged descriptions come with the item pass.
export const items: Record<string, Item> = {
  lorem: { color: '#c0a040' },
  ipsum: { color: '#40a0c0' },
  i_order: { color: '#d8d0b0' },
  i_rope: { color: '#8a6a3a' },
  i_net: { color: '#6a6a6a' },
  i_cage: { color: '#a08020' },
  i_knife: { color: '#b0b0c0' },
  i_calamansi: { color: '#6a9a2a' },
  i_daringness: { color: '#000000' },
  i_feather: { color: '#a0a0a0' },
}

// Given with the order, in s01_title.
export const EQUIPMENT = ['i_order', 'i_rope', 'i_net', 'i_cage', 'i_knife', 'i_calamansi', 'i_daringness']
