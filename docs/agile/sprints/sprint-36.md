# Sprint 36: Come and find me

- **Dates:** 2026-12-31 → 2027-01-07
- **Goal:** More to find in the middle of the road, and easier ways to find each other.
- **Release:** v0.46.0
- **Planning:** HW-104, HW-105, HW-141 and store and launch items stay out, as the Product Owner asked. One branch and one PR, from `main`.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-280 | Story | A Place Laid: six linked quests for levels 20 to 27 | 3 | Done |
| HW-281 | Story | Grizzled creatures: something you’ve beaten may come back tougher, and worth more | 3 | Done |
| HW-282 | Story | Bonds with companions: walk out together and they bring you things | 3 | Done |
| HW-283 | Story | The weigh-in: a fishing contest every week, with prizes by mail | 3 | Done |
| HW-284 | Story | `/call`: bring someone in your group to a dungeon’s door | 3 | Done |
| HW-285 | Story | `/today`: what’s left to do today and this week, in one place | 3 | Done |
| HW-286 | Story | Something new from bosses: treasure you haven’t got comes first | 1 | Done |
| HW-287 | Story | `/stuck`: a way out when you can’t move | 1 | Done |
| HW-288 | Story | Seven achievements for the new work, four with titles | 1 | Done |
| HW-289 | Bug | An invitation nobody took left you in a group of one; `/ignore` let invitations and trades through; poisons kept you in fights you’d left | 2 | Done |

## Acceptance criteria

**HW-280.** Each quest opens the next. The second is Forgelord Ashkar in the Cinderforge and the fourth is Morwen in Thornheart Hollow. Not in the free edition.

**HW-281.** One in forty, rolled when a creature of the wider world respawns at level 5 or above. Never named creatures, the starter clearing, war bands, trials or dungeons. 2.2 times the health and 1.25 times the damage. Saved, and gone the next time it respawns.

**HW-282.** Counted by the minute, outside towns and dungeons, and only if you’ve moved. Easy at 30 minutes, Fond at 120, Devoted at 360. One, two or three finds a day: the zone’s own herb, or now and then a gem from the devoted. Saved.

**HW-283.** Scored as a share of the most that kind can weigh, one entry each, the earlier catch winning a tie. 100, 60 and 30% of 40 gold plus 6 a level. Saved, and settled late if the world was off when the week turned.

**HW-284.** Same group, online, not ignoring you. The caller within eight paces of the door and not in combat. Refused in a fight, a dungeon or a caravan. The offer lasts a minute. A parcel or stray treats it like any other easy ride.

**HW-285.** Leaves out zones and dungeons more than a level above you, crafts you don’t know, and in the free edition anything beyond its borders.

**HW-286.** Bags and vault both count. World and raid bosses too. Once you have it all, anything goes.

**HW-287.** Costs nothing and heals nothing.

**HW-288.** Wiser Than It Looked; Taught It Everything It Knows; Wherever You Go; A Place Laid; On the Scales; Pride of the Water; Come and Find Me.

**HW-289.** Bugs, described in the changelog. “Better Together” is now earned by being in a group, not by asking somebody.

## Progress log
- **2026-12-31:** v0.45.0 hadn’t been released, because GitHub never found a Mac for the build. The failed job was run again, and it was published with all nine downloads before this sprint began.
- All ten items built on the Product Owner’s MacBook Pro. `npm run check` and `npm test` passed (348), and the work was pushed before the browser check.
- **Browser check** on that Mac, in headless Chrome with a throwaway world and two players: `/today`, calling somebody to the Drowned Chapel, a grizzled creature, `/stuck`, the weigh-in with Josse, a companion’s bond on the character sheet, and taking Marit Osk’s first quest. No page errors.
- Changed after trying it: `/today` first wrote sixteen lines into a chat box that shows four, so it has a window now. A grizzled creature’s name was cut off.
- Not played through: the new quests from end to end with their dungeons, or how grizzled creatures feel at each level.

  ![Being called to a dungeon’s door](sprint-36-call.jpg)

  ![What’s left to do today](sprint-36-today.jpg)

  ![A grizzled Dune jackal](sprint-36-grizzled.jpg)

  ![Angler Josse and the weigh-in](sprint-36-weighin.jpg)

  ![Marit Osk in Cinderhold](sprint-36-marit.jpg)

## Review
- **Delivered:** 23 of 23 points. Merged as #58 and released as v0.46.0 on 2027-01-01, with all nine downloads.

## Retrospective
- **Went well:** pushing as soon as the tests passed, as the last sprint asked for.
- **To improve:** check that the release came out when a sprint is merged, not when the next one starts.
