# Handoff: Data Formats and Scene Scaffold

**Project:** *The Incarceration of the Songstress*, a 10–15 minute psychological horror game adapted from the poem of the same name (*Made of Saltwater*) and the Ibong Adarna corrido.

**This pass:** define the content formats (levels, rooms, scenes, dialogue, items, songs, triggers, endings) and scaffold every scene as a placeholder so the whole game can be walked start to finish.

**Not in this pass:** assets (art, audio, video), final writing, polish, balancing.

---

## 0. Before you start

1. **Inspect the existing engine first.** Match its file format, naming, folder layout and loading conventions. The schemas below are *reference shapes*, not mandatory syntax. If the engine already has a concept (map, event, common event, switch, variable), map onto it instead of inventing a parallel system.
2. If the engine is RPG Maker (MZ/MV), prefer: maps for rooms, events and common events for triggers, switches and variables for state, and a JSON data file plus a small plugin for anything RPG Maker lacks (item description stages, choice substitution, the scene manifest).
3. **Flag any schema field the engine can't support** in `NOTES_FOR_DESIGNER.md` instead of silently dropping it.

---

## 1. Game in one paragraph (for context)

The player is the youngest prince, sent by his sick father to capture the Adarna, a bird whose seven songs put listeners to sleep and turn them to stone. He climbs Mount Tabor (top-down), reaches the tree at Piedras Platas, and enters seven hallucinatory rooms, one per song (first-person 3D). To stay awake he cuts himself and pours calamansi into the wounds. He captures her in a scene staged as a wedding, and the game ends on the legend's moral, which credits him. The prince is an unreliable narrator. The bird is unreadable to *him* but should be readable to an attentive *player*.

---

## 2. Global state

All of these must be readable and writable by triggers and dialogue conditions.

| Key | Type | Range / values | Purpose |
| --- | --- | --- | --- |
| `view_mode` | enum | `topdown`, `firstperson`, `card` | Current perspective |
| `song_index` | int | 0–7 | Current song (0 = before Piedras Platas) |
| `lethargy` | int | 0–100 | Pull toward sleep; 100 triggers the sleep path |
| `numbness` | int | 0–100 | Rises with cuts; drives degraded visuals and the failing reality check |
| `calamansi` | int | 7 → 0 | One spent per song |
| `cuts` | int | 0+ | Total incisions |
| `reality_check` | enum | `reliable`, `costly`, `failed` | Whether a cut still proves he's awake |
| `saturation` | float | 1.0 → 0.0 | Global palette multiplier, falls in songs 5–7 |
| `redactions_seen` | int | 0+ | For tracking and tuning |
| `vulnerable_attempts` | int | 0+ | Times the player chose a vulnerable option |
| `statues_listened` | set | statue ids | Real statues the player heard fully (song grammar unlock) |
| `bride_flickers` | int | 0+ | Times the morph almost became a woman's face |
| `ending` | enum | `canon`, `stone`, *(open)* | Resolved ending |

**Derived rules** (implement as functions, values are placeholders to tune):
- `reality_check` = `reliable` if `numbness < 40`, `costly` if `< 75`, else `failed`.
- `saturation` = `1.0` until `song_index >= 5`, then steps down per song.
- `lethargy` reaching 100 routes to the **stone ending**, not a game over screen.

---

## 3. Content formats

Use JSON (or the engine's equivalent). All ids are `snake_case` and unique per type.

### 3.1 Scene manifest

One file listing every scene in play order. This is the spine.

```json
{
  "scenes": [
    {
      "id": "s01_title",
      "order": 1,
      "title": "The king is sick",
      "view_mode": "card",
      "target_seconds": 30,
      "rooms": ["r_title"],
      "pillars": ["taking_as_love"],
      "adarna_beat": "PLACEHOLDER: none on screen; mention only through the order",
      "beat_note": "The order. His equipment.",
      "next": "s02_foot_of_tabor"
    }
  ]
}
```

- `pillars`: one or more of `unreliable_eyes`, `pain_for_feeling`, `taking_as_love`, `unheard_art`.
- `adarna_beat`: **required, non-empty.** What she does in this scene that isn't about him. This is a design rule; see validation.

### 3.2 Room

```json
{
  "id": "r_song_04",
  "scene": "s06_song_4",
  "view_mode": "firstperson",
  "layout_ref": "PLACEHOLDER_LAYOUT",
  "anchor": "wound",
  "palette": { "saturation_override": null, "tint": "PLACEHOLDER" },
  "bird_form": "form_04",
  "entities": ["e_tree", "e_cage_offside"],
  "on_enter": ["t_song_start"],
  "on_exit": ["t_song_end"],
  "exits": [{ "to": "r_song_05", "condition": "song_complete" }]
}
```

- `anchor`: the recurring object that ties hallucinatory rooms together (`tree`, `wound`, `cage`). Required for song rooms.
- `layout_ref`: placeholder string until maps exist. The engine should load a gray-box fallback.

### 3.3 Entity

Covers monuments, real statues, camps, traces and the bird.

```json
{
  "id": "e_monument_01",
  "kind": "monument",
  "register": "legend",
  "sprite_ref": "PLACEHOLDER",
  "interact": "d_monument_01",
  "flags_on_interact": []
}
```

`kind`: `monument` | `statue_real` | `brother_statue` | `camp` | `trace` | `bird` | `prop`.
`register`: see 3.4.

### 3.4 Dialogue

Each line has a **register**, which controls the text box style. Final styling comes later; for now each register just needs a distinct placeholder look.

| Register | Who | Placeholder look |
| --- | --- | --- |
| `prince` | The prince | Default box |
| `legend` | Monuments, the narrator, the final card | Flat, clinical, all caps optional |
| `statue_real` | Petrified men at the top | Faint, fragmented |
| `song` | The bird (motif, not words) | No text box, or motif symbols only |
| `song_subtitled` | The bird, understood (stone ending only) | Unique look, used once |
| `redaction` | Self-censorship | Black box plus "(You've chosen to not remember this part.)" |
| `system` | Inventory, prompts | Default system |

```json
{
  "id": "d_song_02_rest",
  "nodes": [
    {
      "id": "n1",
      "register": "prince",
      "text": "PLACEHOLDER: he notices the color shift",
      "screen_truth": "PLACEHOLDER: what the screen shows, if it contradicts the text",
      "next": "c1"
    }
  ],
  "choices": [
    {
      "id": "c1",
      "options": [
        { "label": "PLACEHOLDER: rest", "tags": ["vulnerable"], "next": "n2" },
        { "label": "PLACEHOLDER: keep watch", "tags": [], "next": "n3" }
      ],
      "collapse_to": null
    }
  ]
}
```

**Two choice behaviors to support:**
- **Substitution:** any option tagged `vulnerable` (cry, rest, turn back, ask her name) is replaced at runtime by a cut sequence. Increment `vulnerable_attempts`, `cuts`, and `numbness`. Configurable per choice (`"substitute": "t_cut"`), so it can fire only two or three times in the whole game.
- **Collapse:** if `collapse_to` is set, every option leads to that node regardless of the pick. The player chooses; the output is the same.

**`screen_truth`:** optional field on a line. When set, the scene shows something that contradicts the text (e.g. "she's smiling" while the sprite doesn't change). Implement as a hook that applies a visual state when the line plays.

### 3.5 Item (staged descriptions)

```json
{
  "id": "i_rope",
  "name": "Rope",
  "removable": true,
  "stages": [
    { "when": "default", "desc": "PLACEHOLDER: Enchanted. It won't hurt her." },
    { "when": "scene>=s10_capture", "desc": "PLACEHOLDER: Like the cord at a wedding." }
  ]
}
```

Items to scaffold: `i_order`, `i_rope`, `i_net`, `i_cage`, `i_knife`, `i_calamansi` (count 7), `i_daringness` (equipped, `removable: false`, empty description), `i_feather` (found on the ascent, description and color change per `song_index`).

### 3.6 Song and form

```json
{
  "id": "form_01",
  "song_index": 1,
  "color_note": "PLACEHOLDER: shallow sea",
  "motif_ref": "PLACEHOLDER_AUDIO",
  "morph_ref": "PLACEHOLDER_VIDEO",
  "lethargy_per_tick": 0,
  "visual_quality": "high",
  "grammar_tag": "PLACEHOLDER: what the song is actually about (lullaby, season)"
}
```

- `visual_quality`: `high` (songs 1–3), `turning` (4), `degraded` (5–7).
- `morph_ref` falls back to a solid color card labeled with the form id until video exists.
- Add a `frozen_frame_ref` on `form_07` for the cage.

### 3.7 Trigger

```json
{
  "id": "t_cut",
  "actions": [
    { "op": "inc", "key": "cuts", "by": 1 },
    { "op": "inc", "key": "numbness", "by": "PLACEHOLDER" },
    { "op": "dec", "key": "lethargy", "by": "PLACEHOLDER_SCALED_BY_reality_check" },
    { "op": "play", "ref": "PLACEHOLDER_SFX_CUT", "skip_if": "numbness>=75" },
    { "op": "redact", "if": "song_index>=4" }
  ]
}
```

Minimum op set: `set`, `inc`, `dec`, `goto_scene`, `goto_room`, `play`, `redact`, `set_view`, `flag`, `if/else`, `wait`, `show_card`.

### 3.8 Save point

The save point is the foot of the golden tree. **Saving is sleeping:** each save adds `lethargy` (amount is a placeholder). Do not add any other save point in Piedras Platas. Ascent saves can follow engine defaults.

### 3.9 Ending

```json
{
  "id": "end_canon",
  "condition": "capture_complete",
  "sequence": ["t_cage_freeze", "t_silence", "c_legend_card", "t_her_note"],
  "notes": "PLACEHOLDER: legend card text is the poem's moral; prince shown as heroic painting"
}
```

- `end_canon`: the capture.
- `end_stone`: `lethargy` hits 100. The prince turns to stone. This is the **only** place `song_subtitled` appears.
- Leave room for more endings; don't hardcode two.

---

## 4. Scene scaffold to create

Create every scene, room, entity, dialogue file and trigger below with placeholder content so the game runs start to finish with gray boxes and placeholder text.

| # | Scene id | View | Target | Rooms | Key placeholders |
| --- | --- | --- | --- | --- | --- |
| 1 | `s01_title` | card | 0:30 | `r_title` | The order; equipment given |
| 2 | `s02_foot_of_tabor` | topdown | 1:30 | `r_foot` | 4 monuments (legend register); first inventory check |
| 3 | `s03_ascent` | topdown | 2:00 | `r_ascent_a`, `r_ascent_b` | Eldest's camp, second son's camp, her traces (flowers, stream, feather, silent birds), optional tool puzzles |
| 4 | `s04_piedras_platas` | firstperson | 1:00 | `r_tree` | Brother statues, real statues, telltale statue, save point, first sight: she sings to the statues |
| 5 | `s05_songs_1_3` | firstperson | 2:30 | `r_song_01` – `r_song_03` | Reality check `reliable`; first cuts; bride flicker slot |
| 6 | `s06_song_4` | firstperson | 1:00 | `r_song_04` | Violin moment; first redaction; she looks back and keeps singing |
| 7 | `s07_songs_5_7` | firstperson | 2:00 | `r_song_05` – `r_song_07` | Desaturation; warm and gentle rooms; reality check fails |
| 8 | `s08_capture` | topdown | 1:00 | `r_capture` | Net/veil, rope/cord with vows, cage, frozen frame, silence |
| 9 | `s09_legend` | card | 0:30 | `r_legend` | Moral card; her note or telltale line |
| — | `s99_stone` | card | — | `r_stone` | Stone ending; subtitled song |

---

## 5. Validation script

Add a content lint (a CLI script or editor check) that fails on:

- A scene with an empty `adarna_beat` or no `pillars`.
- A song room with no `anchor`.
- Any dangling reference (scene, room, entity, dialogue, trigger, item, form).
- A `song_subtitled` line outside `end_stone`.
- More than one save point in Piedras Platas.
- Substitution configured on more than three choices in total (warning, not error).

The lint should also **print a placeholder report**: every `PLACEHOLDER` string grouped by scene, so the designer can see what's left to write.

---

## 6. Placeholder conventions

- Text: `PLACEHOLDER: <what goes here>`. Never invent final dialogue.
- Asset refs: `PLACEHOLDER_<TYPE>` or an id that doesn't resolve yet. The engine must show a labeled gray box or colored card, never crash.
- Numbers to tune: `PLACEHOLDER` or a sane default with a `// TUNE` comment.

---

## 7. Acceptance criteria

- [ ] The game runs from `s01_title` to `s09_legend` with no assets.
- [ ] The stone ending can be reached by letting `lethargy` hit 100.
- [ ] `view_mode` switches at the right scenes (topdown → firstperson → topdown → card).
- [ ] Vulnerable choices trigger a cut, and choice collapse works.
- [ ] Item descriptions change by stage.
- [ ] `numbness` drives `reality_check`, and song rooms 5–7 drop `saturation`.
- [ ] The save point adds lethargy.
- [ ] The lint passes and prints the placeholder report.
- [ ] `NOTES_FOR_DESIGNER.md` lists every schema field you couldn't support and every assumption you made.

---

## 8. Leave these open (don't decide)

- Colors and motifs for forms beyond those named in the poem (shallow sea, spring asters, sheer splendor, gold).
- Whether a droppings-style hazard exists (currently cut; if added, it should read as a sleep threat, not the bird attacking).
- The final beat: a note from the cage or a "telltale" line.
- How often the bride flicker recurs.
- All tuning values.
