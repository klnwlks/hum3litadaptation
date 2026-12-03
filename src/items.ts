import type { Item, State } from './engine/types'
import { num } from './game/state'

const atCapture = (s: State) => s.flags.room === 'r_capture' || !!s.flags.capture_complete

// Descriptions change by stage.
export const items: Record<string, Item> = {
  lorem: { color: '#c0a040' },
  ipsum: { color: '#40a0c0' },
  i_order: { color: '#d8d0b0', name: 'The order', desc: "My father's seal. The king is sick. Bring back the bird whose song can heal him." },
  i_rope: {
    color: '#8a6a3a',
    name: 'Rope',
    desc: (s) =>
      atCapture(s)
        ? 'Braided and knotted twice, like the cord at a wedding. It was never enchanted.'
        : "The hermit enchanted it. It will not hurt her, he said. I did not ask who it hurts.",
  },
  i_net: {
    color: '#6a6a6a',
    name: 'Net',
    desc: (s) => (atCapture(s) ? 'Fine and pale. A veil, lifted over her once.' : 'Light as breath, strong as chain. It will keep her safe on the way home.'),
  },
  i_cage: { color: '#a08020', name: 'Cage', desc: 'A golden cage, large enough for a bird that sings. It was built for a guest.' },
  i_knife: { color: '#b0b0c0', name: 'Knife', desc: 'Short, plain, sharp. It keeps me awake.' },
  i_calamansi: {
    color: '#6a9a2a',
    name: (s) => `Calamansi x${num(s, 'calamansi')}`,
    desc: 'One for each song. Squeezed into the cut, it stings enough to stay awake.',
  },
  i_daringness: { color: '#000000', name: 'Daringness', desc: '' },
  i_feather: {
    color: '#a0a0a0',
    name: 'Feather',
    desc: (s) =>
      [
        'A grey feather from the mountain path. It is lighter than it should be.',
        'The feather, pale as shallow water. It hums when I hold it still.',
        'The feather has turned the violet of asters. It is warm.',
        'The feather, every color at once, none of them keeping.',
        'The feather is the yellow-green of a healing bruise. I do not remember picking it up.',
        'The feather is rose, dull as dust.',
        'The feather is yellow as ripe fruit.',
        'The feather is gold. It weighs nothing.',
      ][Math.min(7, num(s, 'song_index'))],
  },
}

// Given with the order, in s01_title.
export const EQUIPMENT = ['i_order', 'i_rope', 'i_net', 'i_cage', 'i_knife', 'i_calamansi', 'i_daringness']
