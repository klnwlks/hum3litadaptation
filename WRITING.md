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
  lines: [line('prince', 'Asters push up through the floorboards. Every head is turned toward her.')],
},
```
**Only edit what's inside `lines: [...]`** (and choice `text`). Leave `id`, `after`, `shown`, `wrap`, `tile`, `model`, `color` and `height` alone; they're the wiring.

Props (`src/levels/props/`) are looks only and say nothing. A placed prop talks only if its level gives it `lines`, and `lines: []` keeps it silent:
```ts
c: colasisi,                                                   // silent
B: { ...mountainWhiteEye, id: 'e_trace_birds', lines: ['…'] }, // talks
```
Scattered wildlife (`withFauna`) is always silent.

How lines are written:
- `line('prince', 'text')` is one line of dialogue. The first argument is the register, the voice the line is in.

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
enter: [line('prince', 'The climb is easy. Easier than it should be.')],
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
  { id: 'e_flower', ..., lines: [line('prince', 'One flower, paler than the rest. I pick it for the king.')] },   // what he sees
  { color: '#a0a0a0', lines: [line('prince', 'A feather, off her branch. I put it in my coat.')] },            // what is really there
  'feather',                                                                           // read back at the capture
),
```
The second set only shows during the flicker right after a cut. Write the first as he wants it to be and the second as it really is. The gap between them is how the player sees through him.

## 7. Her
```ts
H: her(2, [line('song', '♪ small bright notes opening one by one, like a mountain waking ♪')], { ... }),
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
What you can read from `s`:

| Helper | Returns |
|---|---|
| `num(s, 'cuts')` | Any number in the game state: `cuts`, `numbness`, `lethargy`, `song_index`, `calamansi`, `bride_flickers`, `vulnerable_attempts`, `redactions_seen` |
| `realityCheck(s)` | `'reliable' \| 'costly' \| 'failed'` |
| `saturation(s)` | 1 down to 0 (color draining in songs 5–7) |
| `dreamActions(s)` | Which dream actions he did, e.g. `['net', 'feather']` |
| `flickering(s)` | True during the glimpse of reality after a cut |
| `knifeFound(n)(s)` | Whether he has taken up the knife in song `n` |
| `s.items.has('i_feather')` | Whether he holds an item |
| `s.flags['capture:net']`, `s.view === '3d'` | Any flag; which view the camera is in |

`num`, `realityCheck`, `saturation` and `dreamActions` come from `src/game/state.ts`; `flickering` and `knifeFound` from `src/levels/songs/dream.ts`. Import what you use.

## 9. Registers
| Register | Who speaks | Shown as |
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

## 11. Helper reference

### Text you write
| Helper | File | What it is |
|---|---|---|
| `line(register, text)` | `src/levels/room.ts` | One line of dialogue in a register. |
| `card(label)` | `src/levels/room.ts` | A stand-in **image**: a gray card with the label written on it. Replace it with a real path like `'/art/x.png'` once the art exists. |
| `KNIFE_LINES` | `src/levels/songs/dream.ts` | What he says when he takes up the knife, one entry per song |
| `DONE` | `src/levels/endings.ts` | What each dream action really was, read back at the capture |
| `REDACTION` | `src/game/state.ts` | The redaction text |

### Wrappers around your lines (rewrite the text inside, keep the wrapper)
| Helper | What it does to your text |
|---|---|
| `her(n, lines)` | Her in song room `n`. Your lines are her singing (`song` register). |
| `twin(dream, real, action?)` | Two versions of one object: what he sees, and what's really there (shown only during the flicker after a cut). You write both. |
| `rest('Sit')` | A choice to give up and rest. The first 3 times anyone picks one in the game, it becomes a cut instead. After that it adds lethargy. Your text is the choice label. |
| `vulnerable(choice)` | Same idea for any choice: crying, turning back, asking her name. |
| `collapse(['A', 'B'], lines)` | Several choices that all lead to the same lines. |
| `findKnife(n)` | Put it in a choice's `after:`. Picking that choice is him taking up the knife, which cuts and ends the song. Keep it on the choice that finds the knife. |
| `pickup({ ..., item })` | The object gives an item and disappears after its lines (the feather on the ascent). |
| `endRoom` / `cardRoom` | Full-screen card scenes: the endings and the title. |

### Wiring (leave it alone)
- **Changes the game state:** `inc`, `cut`, `addLethargy`, `dreamAction`. They show up in `after:`, where they change the numbers. Move one only if you mean to change what the scene does.
- **Builds rooms and props:** `grayBox`, `songRoom`, `woodland`, `withFauna`, `prop`, `pair`, `resolve`, `forms`, `photo`, `tex`, `FLASHLIGHT`, `treeFern`, `bark`, `foliage`, `fernImages`, `Piece`, `Room`.
- **Tuning numbers:** `SONG_TICK_SECONDS`, `SAVE_LETHARGY` and the other `// TUNE` constants in `src/game/state.ts` and `src/levels/songs/dream.ts`.
- **Starting equipment:** `EQUIPMENT` in `src/items.ts` is the list of items handed over on the title card.

### Fields on objects
- **Yours:** `lines` and choice `text`.
- **Leave alone:** `id`, `tile`, `wrap`, `shown`, `after`, `model`, `color`, `height`, `elevation`, `light`, `sound`.

## 12. Before you commit
```sh
npx tsc -b                       # catches missing quotes or commas
npx oxlint                       # lint
```

## Suggested order
Do `approach.ts` (Tabor) first, to set the prince's voice. Then write the seven song rooms in order, because the voice decays as the songs go on, and the endings last. The capture reveal (`DONE`) only works once you know what each dream object stood for.
