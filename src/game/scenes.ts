// The spine: every scene in play order. `next` undefined ends the game.
export type ViewMode = 'card' | 'topdown' | 'firstperson'
export type Pillar = 'unreliable_eyes' | 'pain_for_feeling' | 'taking_as_love' | 'unheard_art'

export interface Scene {
  id: string
  title: string
  viewMode: ViewMode
  targetSeconds: number
  rooms: string[]
  pillars: Pillar[]
  // Required: what she does here that isn't about him.
  adarnaBeat: string
  beatNote: string
  next?: string
}

const songs = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `r_song_0${from + i}`)

export const scenes: Scene[] = [
  {
    id: 's01_title',
    title: 'The king is sick',
    viewMode: 'card',
    targetSeconds: 30,
    rooms: ['r_title'],
    pillars: ['taking_as_love'],
    adarnaBeat: 'None on screen. She is named only through the order: the bird whose song heals the king.',
    beatNote: 'The order. His equipment.',
    next: 's02_foot_of_tabor',
  },
  {
    id: 's02_foot_of_tabor',
    title: 'Foot of Tabor',
    viewMode: 'topdown',
    targetSeconds: 90,
    rooms: ['r_foot'],
    pillars: ['unreliable_eyes'],
    adarnaBeat: 'She is in the monuments only as the thing each past prince was sent to take; none of them mention what she was doing.',
    beatNote: '4 monuments (legend register); first inventory check.',
    next: 's03_ascent',
  },
  {
    id: 's03_ascent',
    title: 'The ascent',
    viewMode: 'topdown',
    targetSeconds: 120,
    rooms: ['r_ascent_a', 'r_ascent_b'],
    pillars: ['unheard_art'],
    adarnaBeat: 'Her traces on the path: flowers out of season, a stream that changes color, a feather, birds gone silent in her presence.',
    beatNote: "Eldest's camp, second son's camp, optional tool puzzles.",
    next: 's04_piedras_platas',
  },
  {
    id: 's04_piedras_platas',
    title: 'Piedras Platas',
    viewMode: 'firstperson',
    targetSeconds: 60,
    rooms: ['r_tree'],
    pillars: ['unheard_art'],
    adarnaBeat: 'She sings to the statues, not to him: a vigil for the men who stayed.',
    beatNote: 'Brother statues, real statues, telltale statue, save point.',
    next: 's05_songs_1_3',
  },
  {
    id: 's05_songs_1_3',
    title: 'Songs 1 to 3',
    viewMode: 'firstperson',
    targetSeconds: 150,
    rooms: songs(1, 3),
    pillars: ['pain_for_feeling', 'unreliable_eyes'],
    adarnaBeat: 'She sings to the watchers by the sea, in the garden and in the gallery, in colors that never include him.',
    beatNote: 'Reality check reliable; first cuts; bride flicker slot.',
    next: 's06_song_4',
  },
  {
    id: 's06_song_4',
    title: 'Song 4',
    viewMode: 'firstperson',
    targetSeconds: 60,
    rooms: songs(4, 4),
    pillars: ['pain_for_feeling', 'unreliable_eyes'],
    adarnaBeat: 'She looks back at him and keeps singing to the newest stones, his brothers.',
    beatNote: 'Violin moment; first redaction.',
    next: 's07_songs_5_7',
  },
  {
    id: 's07_songs_5_7',
    title: 'Songs 5 to 7',
    viewMode: 'firstperson',
    targetSeconds: 120,
    rooms: songs(5, 7),
    pillars: ['pain_for_feeling'],
    adarnaBeat: 'Faint outside the windows, in ripeness and then in gold: the only sound in each room that is not about him.',
    beatNote: 'Palace, orchard, cage; the flicker degrades to a frame, a sound, then nothing.',
    next: 's08_capture',
  },
  {
    id: 's08_capture',
    title: 'The capture',
    viewMode: 'topdown',
    targetSeconds: 60,
    rooms: ['r_capture'],
    pillars: ['taking_as_love'],
    adarnaBeat: 'Her silence in the cage is refusal: she stops, and her eyes open on him.',
    beatNote: 'Reveal: bound and caged by his dream actions; frozen frame; her eyes open; silence.',
    next: 's09_legend',
  },
  {
    id: 's09_legend',
    title: 'The legend',
    viewMode: 'card',
    targetSeconds: 30,
    rooms: ['r_legend'],
    pillars: ['taking_as_love', 'unheard_art'],
    adarnaBeat: 'Four notes scratched inside the cage door, in a hand the legend does not record.',
    beatNote: 'Moral card.',
  },
  {
    id: 's99_stone',
    title: 'Stone',
    viewMode: 'card',
    targetSeconds: 0,
    rooms: ['r_stone'],
    pillars: ['unheard_art'],
    adarnaBeat: 'Her song, understood: she was keeping the watchers company, not putting them to sleep.',
    beatNote: 'Stone ending; subtitled song.',
  },
]
