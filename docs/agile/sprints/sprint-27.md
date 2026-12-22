# Sprint 27: Names on the list

- **Dates:** 2026-12-22 → 2026-12-29
- **Goal:** Give every zone something worth hunting, make levelling kinder, and smooth out groups, merchants and the quest log.
- **Release:** v0.37.0
- **Planning:** HW-104, HW-105 and HW-141 still need real players and hardware, and store and launch items wait for the Product Owner, so this sprint's stories are new. The last three sprints served the level cap, so this one leans toward levelling. One branch and one PR, with no testing on either Mac, as the Product Owner asked. Reading the client for these stories found the bugs in HW-197 to HW-199.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-190 | Story | Named creatures: one per zone, with its own lair, trophy Epic and `/named` | 5 | Done |
| HW-191 | Story | Dailies on the road up: Walk the Hedges, Fresh Tracks and Count the Lanterns, from levels 7, 13 and 22 | 2 | Done |
| HW-192 | Story | Name-Taker and Struck from the List: achievements for named creatures | 1 | Done |
| HW-193 | Story | Rested experience: double experience for kills after time in town or logged out | 3 | Done |
| HW-194 | Story | `/ready`: a ready check for groups and raids | 3 | Done |
| HW-195 | Story | Sell all spare Uncommon gear in one go | 2 | Done |
| HW-196 | Story | Abandon a quest from the quest log | 2 | Done |
| HW-197 | Bug | Merchants showed no price for most gear, and wouldn't buy the Hollow Crypt's Epics | 1 | Done |
| HW-198 | Bug | The quest log tracked any creature, showed 60 XP for every quest, and couldn't find the Hollow Crypt | 2 | Done |
| HW-199 | Bug | Nearby chat leaked between copies of a dungeon; two pairs of townsfolk shared a name; the free edition said nine zones | 1 | Done |

## Acceptance criteria

**HW-190.** *As a player, I want something in each zone worth hunting.*
- Eleven named creatures, one per zone, each with a fixed lair away from towns, roads, water and dungeon doors, the same in every world. Four times the health and 1.35 times the damage of a creature of its level; four times the experience.
- Each is one of its zone's kinds, so it counts for that zone's quests. It drops its trophy Epic 35% of the time (between the zone's Rares and its dungeon's Epics), otherwise a Rare. It returns 20 to 40 minutes later, and that timer survives a restart.
- Chat says when one is within 80 paces; it shows on the map and minimap, with a star on its nameplate. `/named` lists all eleven and which you've defeated.

**HW-191.** *As a levelling player, I want a daily before the cap.*
- Walk the Hedges (Harrowford, level 7: 80 gold, 450 experience), Fresh Tracks (Hollowfrost Lodge, level 13: 140 gold, 900) and Count the Lanterns (Duskhollow, level 22: 260 gold, 2,000), each for eight creatures of the zone. Walk the Hedges is in the free edition.

**HW-192.** *As a player, I want credit for the hunt.*
- *Name-Taker:* three different named creatures. *Struck from the List:* all of them, with the title “the Name-Taker”.

**HW-193.** *As a player who can't play every day, I want to catch up a little.*
- Rest fills to a level and a half of experience over 24 hours in a town or at camp, online or not, and at a quarter of that rate logged out elsewhere. Kills give double experience until it runs out. None at the level cap. It is saved with the world.

**HW-194.** *As a group leader, I want to know everyone is ready before a pull.*
- `/ready` starts a check that lasts 30 seconds. Members answer in a popup, or with `/ready` and `/notready`. It ends as soon as everyone online has answered, and names anyone who isn't ready or didn't answer.

**HW-195.** *As a player with full bags, I want to sell the leftovers quickly.*
- The Sell tab offers all unworn Uncommon gear in one go. Worn gear, Rares, Epics and consumables are never included, and everything sold can be bought back.

**HW-196.** *As a player, I want to drop a quest.*
- The quest log's Abandon button (pressed twice) returns an unfinished quest to its giver.

**HW-197 to HW-199.** Bugs, described in the changelog.

## Progress log
- **2026-12-22, loop 1:** all ten items. `npm run check` and `npm test` pass (215).
- **Browser check** (throwaway `DATA_DIR`, headless Chrome in a cloud workspace, software rendering): the ready check popup, the rested stretch of the experience bar, a named nameplate, and the quest log's reward and Abandon button. The merchant's new button wasn't opened there.

  ![A ready check, with rested experience in blue](sprint-27-ready-check.jpg)

  ![The quest log, with the real reward and the Abandon button](sprint-27-quest-log.jpg)

## Review
- **Delivered:** 22 of 22 points.

## Retrospective
- **Went well:** named creatures reused the wilderness's respawn, loot and quest credit, so they needed little new code.
- **To improve:** named creatures' health and damage come from arithmetic, not play. Tune them once people have fought a few.
