# Textures

Photo textures from [Poly Haven](https://polyhaven.com/textures), CC0 (public domain), downscaled to 64×64.
Rebuild the 64×64 camera grade and cutouts with `sh scripts/textures.sh`.

| File | Poly Haven asset |
| --- | --- |
| floorboards | old_wooden_floor_02 |
| wallpaper | decrepit_wallpaper |
| overgrowth | moss_wood |
| parquet | herringbone_parquet |
| plaster | white_plaster_rough_01 |
| bedroom-floor | old_wood_floor |
| bedroom-wall | patterned_plaster_wall |
| marble-checker | checkered_pavement_tiles |
| hall-wall | plastered_stone_wall |
| table | dark_wooden_planks |
| leaf-litter, woodland-floor | forest_floor |
| trunk, trunk-face, gold-bark, forest-distant | bark_willow |
| black-marble | dark_rock |
| gold-bars | metal_plate |
| sand | coast_sand_01 |
| wet-sand | damp_beach_sand |
| bluff | mossy_sandstone |
| grass, tabor-grass | sparse_grass |
| dirt | dirt |
| canopy, forest-crown, forest-top, forest-distant, orchard-crown, gold-crown, woodland-crown-* | forest_leaves_02 |
| rock | mossy_rock |
| statue-rock | mossy_rock, regraded for petrified figures |
| statue-sandstone | mossy_sandstone, regraded with horizontal dressing marks |
| statue-moss | moss_wood, regraded for statue overgrowth |
| statue-marble | white_plaster_rough_01, regraded with procedural veining |
| skybox-morning-* | kiara_3_morning (HDRI, tonemapped), cut into a 1024px cube with the sun pasted onto every side, a ghost ridge and mismatched seams |

## Gallery paintings

`painting-*.png` are heavily warped and recolored in-game paintings by Kristoffer Zetterstrand from Minecraft: Java Edition 1.21.1. The Minecraft artwork is not part of the CC0 photo set.

To regenerate the canvas textures from a local client JAR, run `python3 scripts/gallery-paintings.py /path/to/1.21.1.jar public/textures`.
