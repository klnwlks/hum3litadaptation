# Writing dialogue in hum3

## 1. Setup
```sh
npm run dev
```
Saving a file reloads the game automatically.

To start in the room you're writing, change `start="r_title"` in `src/App.tsx` to that room's id (`r_song_02` and so on). Change it back afterwards. Starting this way skips the earlier rooms, so their flags and items won't be set.

## 2. Where lines live
Each object on a map gets an entry in that room's `legend`, keyed by its map letter. What it says is in `lines:`. Here is the garden flower (`src/levels/songs/garden.ts`):
```ts
P: {
  tile: '=', color: '#a04070', height: 0.3, image: tex(...),
  lines: [ph('prince', 'flowers through the floorboards, turned toward her song')],
},
```
**Only edit what's inside `lines: [...]`** (and choice `text`). Leave `id`, `after`, `shown`, `wrap`, `tile`, `model`, `color` and `height` alone; they're the wiring.

Props (`src/levels/props/`) are looks only and say nothing. A placed prop talks only if its level gives it `lines`, and `lines: []` keeps it silent:
```ts
c: colasisi,                                                   // silent
B: { ...mountainWhiteEye, id: 'e_trace_birds', lines: ['…'] }, // talks
```
Scattered wildlife (`withFauna`) is always silent.

What the placeholder text gives you:
- `ph('prince', 'the brief')` shows "PLACEHOLDER: the brief". The brief tells you what the line has to do.
- The first argument is the register, the voice the line is in.

### Files in play order
| # | File | Contents |
|---|---|---|
| 1 | `src/levels/tabor/approach.ts` | Title card, foot of Tabor (monuments, wreath, plinth), both ascent rooms (camps, traces, feather) |
| 2 | `src/levels/tabor/tree.ts` | Piedras Platas: statues, brothers, telltale statue, save point, first sight of her |
| 3 | `src/levels/songs/shore.ts` | Song 1 |
| 4 | `src/levels/songs/garden.ts` | Song 2 (bride flicker) |
| 5 | `src/levels/songs/gallery.ts` | Song 3 |
| 6 | `src/levels/songs/childhood.ts` | Song 4 (violin, first redaction) |
| 7 | `src/levels/songs/palace.ts` | Song 5 |
| 8 | `src/levels/songs/orchard.ts` | Song 6 |
| 9 | `src/levels/songs/cage.ts` | Song 7 |
| — | `src/levels/songs/dream.ts` | What he says on taking up the knife in each song (`KNIFE_LINES`); every song uses these |
| — | `src/game/state.ts` | The cut line for songs 1–3 (`cutLines`) |
| 10 | `src/levels/endings.ts` | Capture, legend card, stone ending |
| — | `src/items.ts` | Item names and descriptions, including the ones that change by stage |

## 3. Line shapes
```ts
'Plain text, no name tag.'
{ speaker: 'prince', text: 'With a name tag.' }
{ speaker: 'prince', text: 'With a picture.', image: '/art/x.png' }       // image over the box
{ image: '/art/x.png', full: true }                                       // picture only, no box
{ speaker: 'legend', text: '…', sound: '/sounds/bell.ogg' }               // plays once
```
- Several lines in a row play one after another. Each line is one box; E/Space/Enter advances.
- **Apostrophes:** write `"He didn't."` in double quotes, or escape it: `'He didn\'t.'`.
- **Length:** the box is a fixed size and the text doesn't scroll. Keep each line to about 2–3 sentences and split anything longer into separate lines. Check how it looks in game.

## 4. The rooms' lines
`enter: [...]` plays every time the room loads, before the player can move:
```ts
enter: [ph('prince', 'the climb is eerily easy')],
```

## 5. Choices
```ts
lines: [
  {
    speaker: 'prince',
    text: 'Garden shears, half-buried in the flowers.',
    choices: [
      { text: 'Trim the flowers', lines: ['They grow back before he lets go.'] },
      { text: 'Look at the blades', lines: ['Not shears.'], after: findKnife(2) },
    ],
  },
],
```
- Picking a choice replaces the rest of the conversation with that choice's `lines`.
- Keep any `after:` that's already there. It's what moves the game on: `findKnife(n)` is the cut and the exit from the song.
- `requires: (s) => ...` hides a choice until its condition holds.

### Special choices (already wired, just rewrite the text)
| Helper | What it does | Where |
|---|---|---|
| `rest('Sit')` | A vulnerable choice. While the game-wide budget lasts (3), it becomes a cut; after that it adds lethargy and leads toward the stone ending | Chairs and beds in the song rooms |
| `vulnerable({ text, lines })` | Turns any choice into one of these | Use it for crying, turning back, asking her name |
| `collapse(['A', 'B', 'C'], lines)` | Every option gives the same result | When choosing shouldn't matter |

## 6. Dream objects and what's really there (`twin`)
```ts
f: twin(
  { id: 'e_flower', ..., lines: [ph('prince', 'one flower to pick; he picks it')] },   // what he sees
  { color: '#a0a0a0', lines: [ph('prince', 'a feather off her branch')] },            // what is really there
  'feather',                                                                           // read back at the capture
),
```
The second set only shows during the flicker right after a cut. Write the first as he wants it to be and the second as it really is. The gap between them is how the player sees through him.

## 7. Her
```ts
H: her(2, [ph('song', 'the mountain waking; the flowers open...')], { ... }),
```
Lines in the `song` register are her singing. The handoff says these are motifs, not words; she never speaks to him. The one place she's understood is `song_subtitled`, and it belongs only in the stone ending (`src/levels/endings.ts`).

## 8. Lines that change with the story
Make `lines` a function of the game state:
```ts
import { num } from '../../game/state'

lines: (s) => num(s, 'cuts') >= 3
  ? ['His hand is steadier now.']
  : ['His hand shakes.'],
```
Useful values to check:
- `num(s, 'cuts')`, `'numbness'`, `'lethargy'`, `'song_index'`, `'calamansi'`
- `realityCheck(s)`: `'reliable' | 'costly' | 'failed'`
- `s.items.has('i_feather')`
- `s.flags['capture:net']`, `s.view === '3d'`

## 9. Registers
| Register | Who speaks | Placeholder now |
|---|---|---|
| `prince` | Him (an unreliable narrator) | Name tag "prince" |
| `legend` | Monuments, the narrator, the final card | Name tag "legend" |
| `statue_real` | The petrified men | Name tag |
| `song` | Her | Name tag |
| `song_subtitled` | Her, understood (stone ending only) | Name tag |
| `redaction` | Self-censorship (from song 4 on) | Automatic, in `src/game/state.ts` |
| `system` | Inventory, prompts | Name tag |

Whether the player should see the name tag at all is a design decision. Once registers get their own looks, the tag will probably go away.

## 10. The other text
- **The knife lines for each song:** `KNIFE_LINES` in `src/levels/songs/dream.ts`. Index 1–7, one per song.
- **The cut line in songs 1–3:** `cutLines` in `src/game/state.ts`.
- **Item descriptions:** `src/items.ts`. `desc` can be a function, like the rope, which reads differently at the capture.
- **Endings:** `src/levels/endings.ts`. The `DONE` map holds the reveal at the capture, one line for each dream action. `legend` and `stone` are `endRoom`s: their last argument is the final image, shown as an image-only line after the cards and then held on screen for good.

## 11. Before you commit
```sh
npx tsc -b                       # catches missing quotes or commas
grep -rn "PLACEHOLDER" src       # what's left
```

## Suggested order
Do `approach.ts` (Tabor) first, to set the prince's voice. Then write the seven song rooms in order, because the voice decays as the songs go on, and the endings last. The capture reveal (`DONE`) only works once you know what each dream object stood for.
