# Sprint 33: Weather and stone

- **Dates:** 2026-12-25 → 2027-01-01
- **Goal:** Reasons to stop, look up and stay out: something to stand and fight for in every zone, skies that change, and a fire to sit by.
- **Release:** v0.43.0
- **Planning:** HW-104, HW-105, HW-141 and store and launch items stay out, as the Product Owner asked. One branch and one PR, stacked on Sprint 32 (#54), which was still open when this began.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-250 | Story | Trial stones: one in every zone, with three waves to beat each day | 5 | Done |
| HW-251 | Story | Weather: each zone’s own, shared by everyone, with small effects | 5 | Done |
| HW-252 | Story | Campfires: light one out in the open to mend, rest and eat by | 3 | Done |
| HW-253 | Story | The camp garden: four beds of herbs that grow while you’re away | 3 | Done |
| HW-254 | Story | Linnet Wren’s round: seven linked quests across six towns | 3 | Done |
| HW-255 | Story | Lost property: Rare and Epic things left behind come by mail | 2 | Done |
| HW-256 | Story | `/fight`: a fight meter for you and your group | 2 | Done |
| HW-257 | Story | Marks on the map, with an arrow on the minimap | 2 | Done |
| HW-258 | Story | Seven achievements for the new work, three with titles | 1 | Done |
| HW-259 | Bug | Objectives list, quest log buttons, casting while setting off, a map mark that never cleared, a flaky herb test | 3 | Done |

## Acceptance criteria

**HW-250.** Fixed places, clear of the zone’s shrine and named creature. The level is that of whoever wakes it, kept within the zone’s range. Alone: one creature, then two, then a champion with 2.2 times the health; one more in each wave for each group member close by, up to five people. The stone restores 40% of health and power after each of the first two waves. It ends if nobody is left standing within 40 paces, or after eight minutes, and can be tried again a minute later. Pays 30 gold plus 7 a level, once a day for each person at each stone, and a gem the first time. Not saved while under way.

**HW-251.** Twelve-minute spells worked out from the clock, so nothing is saved or sent but a name. Rain: fish bite a third sooner. Fog, snow, ash and sand: creatures notice you from 20% less far off. Falling stars: twice the chance of a gem from ore. Nothing changes in dungeons.

**HW-252.** Not in towns or dungeons, in combat or on water. One each, for ten minutes, a minute apart. Within seven paces and out of combat: 6% of health a second (2% elsewhere), extra power, rest as in town, and meals that last an hour. Anybody may use it.

**HW-253.** Needs Herbalism. One herb gives four, five from skill 50 and six at 100, after six hours by the host’s clock. A bed that won’t fit in your pouch waits.

**HW-254.** Each quest opens the next, from level 5 to level 28. The free edition has the first two.

**HW-255.** When loot runs out, its Rare and Epic pieces go to the owner’s mailbox, up to twenty waiting at a time. Gold and lesser things are lost, as before.

**HW-256.** A fight ends after eight quiet seconds. Only damage a creature had health left for counts. Kept in memory only.

**HW-257.** Click a zone map to mark it, click the mark to remove it, or arrive.

**HW-258.** Stood Your Ground, Every Stone Turned, Couldn’t See a Thing, Better by the Fire, The Long Way Home, Good Ground and Already Wet.

**HW-259.** Bugs, described in the changelog.

## Progress log
- **2026-12-25:** all ten items. `npm run check` and `npm test` pass (304), in the cloud workspace on Node 22 and on the Product Owner’s MacBook Air on Node 26.
- **Browser check** on that Mac, in headless Chrome with a throwaway world: a whole trial, the garden, every kind of weather, a campfire at night, a map mark and Linnet Wren’s first quest. No page errors. About 24 frames a second in every weather, and 23 in clear skies in the same run, so weather costs nothing you’d notice. This isn’t the measurement HW-105 asks for.
- Changed after seeing it: the first rain and sand could hardly be seen; trial progress was hidden in the experience bar; the campfire’s glow had a hard edge.
- **Trial balance** was checked by a test that plays each class alone at levels 8, 22 and 35 in plain Uncommon gear. Warlocks lost most of their trials until the stone began restoring health between waves.
- Not played through: a trial with a real group, or the whole round on foot. Weather sounds haven’t been listened to.

  ![A trial under way](sprint-33-trial.jpg)

  ![Rain on the Downs](sprint-33-rain.jpg)

  ![A campfire at night](sprint-33-campfire.jpg)

  ![The camp garden](sprint-33-garden.jpg)

  ![A mark on the map](sprint-33-map.jpg)

## Review
- **Delivered:** 29 of 29 points.

## Retrospective
- **Went well:** looking at each screen on real graphics changed four things that the tests were happy with.
- **To improve:** weather, like night, makes some numbers depend on the clock; tests should set the sky they need (`world.weather`).
