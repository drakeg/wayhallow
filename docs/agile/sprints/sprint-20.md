# Sprint 20: The Wraithmoor

- **Dates:** 2026-12-10 → 2026-12-17
- **Goal:** More game to play at level 30: a new zone and a new dungeon.
- **Release:** v0.30.0
- **Change of plan:** Sprint 20 was going to be the store launch. On 2026-12-10 the Product Owner decided the game isn't close to ready to sell, so game development comes first and launch work waits until he says otherwise.

| ID | Story | Points | Status |
|---|---|---|---|
| HW-155 | The Wraithmoor: a new zone for levels 28–30 | 8 | Done |
| HW-156 | The Gravelight Catacombs: a level-30 dungeon | 5 | Done |
| HW-157 | Bug: caravans couldn't use the outer ring roads | 1 | Done |

## Acceptance criteria

**HW-155: The Wraithmoor.** *As a level-28 player, I want somewhere new to go, so that the end of levelling isn't only the Reach.*
- A pocket zone against the north wall, between the Emberwaste and Starfall Reach, without moving any existing town, dungeon or road.
- Creatures are level 28 at its edge and 30 at its heart, from its own table of four creatures.
- Lanternwatch has a provisioner, a caravan, a graveyard and four quest givers; a road joins it to the outer ring road, and a delivery from Starfall Rest leads players there.
- The moor has its own ground, scenery, air, music, herb, ore and six pieces of gear, and shows on the maps.

**HW-156: The Gravelight Catacombs.** *As a level-30 group, I want a dungeon that prepares us for the raids.*
- Five players, level 30, with trash packs and a boss with ground circles, a nova, an interruptible heal and adds.
- Its Epics are stronger than the Observatory's and weaker than the raids'.
- A scout at the door gives the boss quest; the Dungeon Finder lists it.

## Progress log
- **2026-12-10:** built the moor as a disc taken out of the Outer Ring, so the four quarters keep their towns, dungeons and roads. Caravans to Lanternwatch failed: the outer ring roads end about 42 m from the towns, just past where a stop picks up a road, so nothing ever travelled them (HW-157). A stop now picks up roads within 20 m of the town's edge. Rendered Lanternwatch and the Catacombs' door in Chromium at noon; the first pass crashed the town builder because an 8×6 house has no roof model, so that house is now 8×8.

![Lanternwatch, and the door to the Gravelight Catacombs](sprint-20-wraithmoor.jpg)

## Review
- **Delivered:** 14 of 14 points: the Wraithmoor and Lanternwatch, the Gravelight Catacombs, and caravans on the outer ring roads.
- **Not yet checked:** a full run of the Catacombs with a real group, and the moor on a real graphics card (the build machine renders in software).

## Retrospective
- **Went well:** zones, quests and dungeons are data, so the new content was mostly data plus tests.
- **To improve:** the outer ring roads had never been used by caravans and no test noticed; the new tests route caravans between Outer Ring towns.
- **Next:** raise the level cap past 30 (HW-158), or whatever the Product Owner picks.
