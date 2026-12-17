# Sprint 22: The Heartglass Delve

- **Dates:** 2026-12-16 → 2026-12-23
- **Goal:** End the new levels in a group fight, and make the level-30 group content worth doing at 35.
- **Release:** v0.32.0
- **Planning:** both stories came from Sprint 21's review. HW-161 and HW-162 touch the same data (dungeon levels and Epic strength), so they go in one pull request.

| ID | Story | Points | Status |
|---|---|---|---|
| HW-161 | The Heartglass Delve: a Shardfields dungeon for levels 33–35 | 5 | Done |
| HW-162 | Retune the raids and the Gravelight Catacombs for level 35 | 3 | Done |

## Acceptance criteria

**HW-161: The Heartglass Delve.** *As a level-33 player, I want a dungeon in the Shardfields, so that the last levels end in a group fight.*
- A five-player dungeon with its door in the Shardfields, away from Brightcairn; trash from the zone's own four creatures at 33–34 and a level-35 boss.
- The boss fight has ground circles, a nova, an interruptible heal and adds at half health, with an enrage timer.
- A scout at the door gives the boss quest; the Dungeon Finder offers it from level 32.
- Three Epics, stronger than the Gravelight Catacombs' and weaker than the raids'.
- The dungeon has its own look (stone, light, crystal), checked in a browser.

**HW-162: Retune for level 35.** *As a level-35 player, I want the raids and the Catacombs to still be a challenge.*
- Raid trash is level 35, bosses 36 and 37 (final), and the raids open at 33; raid Epics are level 35.
- The Gravelight Catacombs move to 31–33, so the group content climbs in step: Catacombs, the Delve, then the raids.
- Existing raid and dungeon tests updated to the new levels.

## Progress log
- **2026-12-16:** dungeons, fights and Epics are data, so both stories were mostly numbers. Raid Epics were fixed at level 30 in code; they now follow the raid's level. The Delve needed one new piece of client code: rose crystal spikes along the walls of the larger rooms (`theme.crystal`). Rendered the boss room in Chrome (software renderer):

![The Heart of the Glass: red stone, rose crystal and pink torchlight](sprint-22-heartglass.jpg)

## Review
- **Delivered:** 8 of 8 points.
- **Not yet checked:** the raids and the Delve with real players at level 35 (HW-104), and the Delve on a real graphics card.

## Retrospective
- **Went well:** a new dungeon is a layout, a fight and three names; the existing tests caught every level that moved.
- **To improve:** raid Epic levels were a hard-coded 30; anything else tied to the old cap should follow the data the same way.
