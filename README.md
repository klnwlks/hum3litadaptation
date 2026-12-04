# hum3

Exploration framework with two views of the same level: a top-down map and a Doom-style first-person 3D view. Walk around, interact with things, read dialogue.

```sh
npm run dev
```

| Key | Top-down | 3D |
| --- | --- | --- |
| Arrows / WASD | Move in 8 directions | Up/Down walk, Left/Right turn |
| Q | Tilt down into 3D | Tilt back up to top-down |
| Esc / M | Open/close the menu (items, status); Up/Down picks an item | same |
| C | Cut, if the level has a `cut` | same |
| E / Space / Enter | Interact, skip typing, advance | same |
| Up/Down or W/S (in dialogue) | Highlight a choice | same |

Everything renders at 240 lines and is scaled up with crisp pixels.

## Making a level

1. Add the module under `src/levels/tabor/` for mountain exploration or `src/levels/songs/` for the dream sequence, and export `defineLevel({...})`. See `src/levels/sample.ts` for a minimal level. Three.js prop models live in `src/levels/props/`.
2. Register it in `src/levels/index.ts`.
3. Register any items it gives in `src/items.ts`. An item is a look plus optional `name` and `desc` (both `Dyn<string>`, so descriptions can change with the story), shown in the menu.

**State** is `{ flags, items, view }`, shared across levels. `view` is `'top'` or `'3d'` and flips halfway through the camera tilt. Any field typed `Dyn<T>` takes either a value or `(state) => value`, re-read on every render, so lines, lights, sounds, lighting, and effects can all change with the story or the view.

**Looks.** Anything drawn takes `{ color, image?, fps?, glow? }`. `image` is a URL (e.g. a file in `public/`), or a list of URLs that loops at `fps` (default 8); `color` shows until every frame loads, or if any fails. Tiles repeat the image once per tile on every side (tall walls tile it vertically) over the color. Image things, image players, and items are cut out where the image is transparent. Dialogue `portrait` also takes a list (looping at 8 fps). `glow: true` draws at full color, ignoring light and fog, so it stays visible from anywhere (a beacon).

A level is:

| Field      | Meaning |
| ---------- | ------- |
| `id`       | Key used by `goto`. |
| `map`      | One string per row, one character per tile. All rows equal width. |
| `tiles`    | Character → `{ color, image?, solid?, faces?, ceiling?, water?, step? }`. Solid tiles are walls. `faces: { n?, e?, s?, w? }` gives a wall side its own look; `ceiling` overrides the ceiling above a floor tile; `water: { color, sky, sun?, waves? }` draws a floor tile as moving water that reflects `sky` at grazing angles, shows `color` looking down and glitters toward `sun: { at, height, color }`; `step` is a footstep sound played while walking on it. |
| `spawn`    | Tile where the player starts. |
| `view`     | `'top'` or `'3d'`: locks the camera. Entering the level tilts to it and Q does nothing. |
| `things`   | Interactables (below). |
| `enter`    | `Dyn<Line[]>` played every time the level loads. |
| `ceiling`  | `{ color, image?, height? }`. Seen only in 3D; `height` (default 1.5) is also the wall height. |
| `sky`      | Color of an open sky: no ceiling is drawn and the background shows this color in 3D. `ceiling.height` still sets the wall height. Set `fog.color` to match so walls fade into it. |
| `lighting` | `Dyn<{ ambient?, ambientColor?, player? }>`. `ambient` 0 (black) to 1 (unshaded, the default); `player` is a light carried by the player. |
| `effects`  | `Dyn<{ vignette?, grain?, scanlines?, aberration?, wobble?, dither?, desaturate?, bloom?, tint?, bleed?, dimming? }>`, each 0 to 1. `dither` reduces colors with an ordered (Bayer) pattern; `desaturate` 1 is grayscale, negative oversaturates; `bloom` makes bright light bleed into its surroundings; `tint: { color, amount }` filters the picture through a color's hue (darks stay dark); `bleed` creeps throbbing red veins in from the edges; `dimming` darkens the entire scene. |
| `perception` | `Dyn<{ drowsiness, cuts, fracture }>`. Drowsiness (0–1) slows movement and muffles the world. An increase in `cuts` triggers an aftermath whose intensity and duration grow with `fracture` (0–1). |
| `fog`      | `Dyn<{ color?, distance } \| undefined>`: fades everything to `color` (default black) by `distance` tiles from the player. In top-down this reads as a vision radius. |
| `ambience` | `Dyn<{ src, volume? } \| undefined>`: looping background sound. It fades in, crossfades into the next level's, and glides to a new `volume` without restarting. |
| `music`    | `Dyn<{ src, volume? } \| undefined>`: looping score beside the ambience, with the same fades. Levels that name the same `src` carry it on without restarting; each cut drags it like a slowing record. Tracks come from `scripts/music/compose.py` into `public/music/`. |
| `counter`  | `Dyn<{ src, volume? } \| undefined>`: a second score played against `music`, heard past the drowsy muffling; cuts do not drag it. A new `src` crossfades in like `music`, but going `undefined` cuts it dead, with no fade. Song rooms use it for his violin. |
| `triggers` | `{ at, size?, when?, enter(ctx) }[]`: `enter` fires each time the player walks into the area while `when` holds. Set a flag in `enter` and test it in `when` to fire once. |
| `cut`      | `(ctx) => void`, runs on the cut key (C) while no dialogue or menu is open. |

A thing is:

| Field       | Meaning |
| ----------- | ------- |
| `id`        | Unique within the level. |
| `at`        | Top-left tile. `size` (footprint) defaults to `{ x: 1, y: 1 }`. |
| `color`, `image`, `imageTop` | Its look. Plain things are boxes. Image things stand on the south edge of their footprint facing the camera in top-down, RPG Maker style, and stand as camera-facing sprites in 3D. `imageTop` replaces `image` in top-down only (a thing with just `imageTop` is a box in 3D). |
| `height`    | Height in 3D, default 1. The top-down view looks north at an angle, RPG Maker style, so a tall thing shows its south face under its top. |
| `elevation` | Height of its bottom in 3D, default 0. Use it to hang things from the ceiling. |
| `solid`     | Blocks movement; default `true`. Non-solid things trigger when stood on. |
| `shown`     | `(state) => boolean`; hidden things don't render, collide, light, sound, or interact. Use `state.view` for things that exist in only one view; make those `solid: false` unless a wall that exists in only one view is the point. |
| `lines`     | `Dyn<Line[]>`. |
| `after`     | `(ctx) => void`, runs when the conversation ends. |
| `patrol`    | `{ every, to }`: every `every` seconds it jumps (no tweening) to the next tile in `[at, ...to]`, looping. Pauses during dialogue; a solid thing skips a jump that would land on the player. |
| `blink`     | Seconds visible, then the same hidden, forever. Visual only: it still collides and interacts. |
| `light`     | `Dyn<Light \| undefined>`: `{ color?, intensity?, radius?, flicker?, blink? }` (`blink`: seconds on, then the same off). |
| `sound`     | `Dyn<{ src, volume?, radius?, clear? } \| undefined>`: looping sound that fades to silence at `radius` (default 6) and pans left/right by where it is relative to you. Set `clear` for voices that should stay unmuffled. |

A `Line` is a string or `{ speaker?, portrait?, image?, sound?, text?, choices? }`. `portrait` is an image shown beside the text; `image` is shown large in the center of the screen above the box (a list loops; `full: true` stretches it over the whole screen); `sound` plays once when the line appears. A line with no `text` and no `choices` hides the box: only its `image` shows, with a pause arrow, until the player advances. A choice is `{ text, requires?, lines?, after? }`: `requires: (state) => boolean` hides it when false; picking it replaces the rest of the conversation with its `lines`, and its `after` runs before the thing's.

`ctx` has `state`, `set(flag, value)`, `give(item)`, `take(item)`, `goto(levelId, tile?)` (tile defaults to that level's `spawn`; the screen fades to black and back, pausing input), `shift(by, turn?)` (moves the player `by` tiles and turns `turn` radians at once, no fade: seamless loops between two stretches that look the same), `play(src, volume?)`, `flash(color?, times?)` (hard-blinks the whole screen; default white, once), `image(frames?, seconds?)` (full-screen image under any dialogue until cleared by a no-arg call, or after `seconds`), `view('top' | '3d')` (forces the camera tilt, e.g. from a trigger), `say(lines)` (opens dialogue, replacing any open one), and `wait(seconds, fn)` (`fn` gets the ctx current when it runs; if dialogue is open when the time is up, it waits for the dialogue to close, in order).

In 3D the camera bobs with each step and sways slightly when standing still.

The player's top-down look is the `player` prop of `<Game>` (default a white box); the player is invisible in 3D. The `stats` prop, `(state) => [label, value][]`, fills the menu's status box. The `menuSounds` prop, `{ open?, close?, move? }`, plays one-shots as the menu opens, closes, and moves between items. The menu pauses movement, patrols, and timers.

Helpers in `src/engine/helpers.ts`:

- `pickup({ ...thing, item })`: gives `item` and disappears after its lines.
- `door({ ...thing, key, opened?, consume? })`: solid with `lines` while locked; with `key` held it plays `opened` and is gone for good.
- `has(item)`, `flag(name)`: conditions for `shown` / `requires`.

`pickup` and `door` store their state in a flag named after the thing `id`, so keep those ids unique across levels.

`defineLevel` throws on ragged rows, unknown tile characters, and duplicate thing ids. `give` throws on items missing from the registry.

**Lighting** falls off by flat distance, like Doom's. Solid tiles cast tile-exact shadows of unbounded height; solid things cast their own top-down outline (a model's projected triangles, otherwise its footprint) at quarter-tile precision, up to their own height, so low things cast short shadows, and never shadow themselves. A thing's light shines from its top, the player's from the top of the player. Things that emit a light don't cast shadows, so a lamp never darkens its own glow. Up to 16 lights per level (player light first); `radius` at most 30.

**Sound** files live in `public/sounds/`, built from Freesound previews by `sh scripts/sounds.sh` (sources and credits in `public/sounds/CREDITS.md`). A tile's `step` can be a list of variants: each step picks one other than the last and varies its pitch and level slightly. The sample references `public/sounds/lorem-*.ogg`; missing files log one warning each and stay silent. Browsers only allow audio after a user gesture, so sound starts on the first keypress.

## Layout

- `src/engine/types.ts`: every authoring type.
- `src/engine/level.ts`: validation, collision, interaction lookup, `resolve`, `Player`.
- `src/engine/helpers.ts`: `pickup`, `door`, `has`, `flag`.
- `src/engine/dialogue.ts`: dialogue model, typewriter timing, choice filtering.
- `src/engine/World.tsx`: 3D scene (walls, floors, ceilings, things, sprites, player), camera tilt, movement.
- `src/engine/material.ts`: the one lit material (images, grid-aligned tiling, sprites) and geometry caches.
- `src/engine/lighting.ts`: occupancy grid, light uniforms, shadow-casting GLSL.
- `src/engine/audio.ts`: sound loading, one-shots, ambience, positional loops.
- `src/engine/PostFX.tsx`: full-screen effects pass.
- `src/engine/Game.tsx`: level, state, view, and dialogue flow; low-res canvas.
- `src/engine/DialogueBox.tsx`, `src/engine/Inventory.tsx`, `src/engine/Menu.tsx`: DOM overlays.
