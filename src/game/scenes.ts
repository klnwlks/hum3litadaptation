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
    adarnaBeat: 'PLACEHOLDER: none on screen; mention only through the order',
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
    adarnaBeat: 'PLACEHOLDER: what she does here',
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
    adarnaBeat: 'PLACEHOLDER: her traces: flowers, stream, feather, silent birds',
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
    adarnaBeat: 'PLACEHOLDER: she sings to the statues, not to him',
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
    adarnaBeat: 'PLACEHOLDER: what she does here',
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
    adarnaBeat: 'PLACEHOLDER: she looks back and keeps singing',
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
    adarnaBeat: 'PLACEHOLDER: what she does here',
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
    adarnaBeat: 'PLACEHOLDER: her silence in the cage is refusal',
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
    adarnaBeat: 'PLACEHOLDER: her note or telltale line',
    beatNote: 'Moral card.',
  },
  {
    id: 's99_stone',
    title: 'Stone',
    viewMode: 'card',
    targetSeconds: 0,
    rooms: ['r_stone'],
    pillars: ['unheard_art'],
    adarnaBeat: 'PLACEHOLDER: her song, understood',
    beatNote: 'Stone ending; subtitled song.',
  },
]
