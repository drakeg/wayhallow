# Sprint 21: Past level 30

- **Dates:** 2026-12-14 → 2026-12-21
- **Goal:** Somewhere to grow after level 30: a higher level cap, with new abilities, talents and a zone to level in.
- **Release:** v0.31.0
- **Planning:** HW-158 (13 points) was too big for one story, so it was split into HW-159 (the cap, abilities and talents) and HW-160 (the zone). A Shardfields dungeon (HW-161) and retuning the level-30 raids (HW-162) were added to the backlog for later.

| ID | Story | Points | Status |
|---|---|---|---|
| HW-159 | Level cap 35: a level-32 ability per class, shield ranks at 34, talents at 35 | 5 | Done |
| HW-160 | The Shardfields: a new zone for levels 31–35 | 8 | Done |

## Acceptance criteria

**HW-159: Level cap 35.** *As a level-30 player, I want to keep growing, so that reaching 30 isn't the end of my character.*
- Characters level to 35; each level past 30 costs 100 × the level in experience, as before. The free edition keeps its own cap.
- Each class learns a new ability at level 32 on a thirteenth action bar slot, key **G**, with its own icon.
- Each class's shield ability gets a Rank II at level 34 that keeps its duration and growth per level.
- A fourth talent tier at level 35 with two choices per class, one changing the new ability.

**HW-160: The Shardfields.** *As a level-31 player, I want a zone made for my level.*
- A pocket zone against the south wall, between Gloamwood and the Sunscar Dunes, without moving any existing town, dungeon or road, and without changing the Wraithmoor.
- Creatures are level 31 at its edge and 35 at its heart, from its own table of four creatures.
- Brightcairn has a provisioner, a caravan, a graveyard and four quest givers; a road joins it to the outer ring road, and a delivery from Lanternwatch leads players there.
- The zone has its own ground, scenery, light, music, herb, ore and six pieces of gear for levels 32–35, stronger than the Wraithmoor's, and shows on the maps.

## Progress log
- **2026-12-14:** the action bar had exactly twelve slots, so the level-32 abilities go on a thirteenth, key **G** (free in the controls). Rank II shields lost their duration at first, because ranks only merged damage over time; ranks now merge shields the same way. The Wraithmoor's pocket code was written for one zone, so pockets are now a list, and the moor keeps its exact shape. The icons are drawn in code (`tools/art/abilities-3.py`). Rendered the Shardfields in Chromium (software renderer): the first ground colour was too pink, so it is now a duller red stone.

![The Shardfields: red stone, rose crystal and a Glassback basilisk](sprint-21-shardfields.jpg)

## Review
- **Delivered:** 13 of 13 points: the level cap of 35 with new abilities, ranks and talents, and the Shardfields with Brightcairn.
- **Not yet checked:** levelling 30 to 35 with a real player (how long it takes), and the zone on a real graphics card.
- **Known gap:** the raids and the Gravelight Catacombs were tuned for level 30 and will be easier at 35 (HW-162).

## Retrospective
- **Went well:** zones, quests and gear are data, and the pocket zone was quick to generalise.
- **To improve:** the rank code only knew about one nested value; the new test checks every shield keeps its other numbers.
- **Next:** a Shardfields dungeon (HW-161) and retuning the level-30 content (HW-162), or what the Product Owner picks.
