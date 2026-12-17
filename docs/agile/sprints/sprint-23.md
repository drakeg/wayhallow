# Sprint 23: Loose ends of the new cap

- **Dates:** 2026-12-17 → 2026-12-24
- **Goal:** Nothing left tuned for the old level cap of 30.
- **Release:** v0.33.0
- **Planning:** HW-104 (playtest the raids) is next in the backlog but needs real players, so it waits. Sprint 22's retrospective asked for anything else tied to the old cap; a search found two: the world boss and Blacksmithing, which stopped at level 30.

| ID | Story | Points | Status |
|---|---|---|---|
| HW-163 | Retune Gharrowmaw for level 35 | 2 | Done |
| HW-164 | Rosecore: a Shardfields ore and a level-34 Blacksmithing tier | 3 | Done |

## Acceptance criteria

**HW-163.** *As a level-35 group, we want the world boss to be a real fight.*
- Gharrowmaw outlevels the cap (level 37) and its stomp hits harder.
- Its Epics are level 35, stronger than the Heartglass Delve's and weaker than the raids'.

**HW-164.** *As a smith at the cap, I want something new to forge.*
- A new ore, Rosecore, found only in the Shardfields; Starmetal stays in Starfall Reach and the Wraithmoor.
- A Rosecore weapon and chest piece at level 34 and Blacksmithing 95, better than Starmetal's.

## Progress log
- **2026-12-17:** both stories are data. Ore veins, the map's Herbs & ore layer, bag colours and the forge list all read the shared tables, so no client code changed and there is no new screen to screenshot.

## Review
- **Delivered:** 5 of 5 points.

## Retrospective
- **Went well:** a grep for the old cap found every leftover.
- **To improve:** the level-35 content still hasn't been played by people (HW-104).
