# Sprint 30: Small company

- **Dates:** 2026-12-24 → 2026-12-31
- **Goal:** More to find in every zone, more to do with the gear you find, and a reason to look in at camp each day.
- **Release:** v0.40.0
- **Planning:** HW-104, HW-105 and HW-141 still need real players and hardware, and store and launch items wait for the Product Owner, so this sprint's stories are new. One branch and one PR, with no testing on either Mac, as the Product Owner asked.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-220 | Story | Companions: one small creature for each zone, called with a whistle you find | 5 | Done |
| HW-221 | Story | Matched sets: a bonus for wearing gear that belongs together | 3 | Done |
| HW-222 | Story | Wayside shrines: one hidden in every zone, each with a daily blessing | 5 | Done |
| HW-223 | Story | Salvaging: blacksmiths break gear down for ore | 3 | Done |
| HW-224 | Story | The peddler: a different pack every day at camp | 3 | Done |
| HW-225 | Story | The bestiary: know a creature well and you hit it harder | 5 | Done |
| HW-226 | Story | Outfits: save what you’re wearing and change in one go | 3 | Done |
| HW-227 | Story | The day’s first descent: extra gold and experience for your first dungeon each day | 2 | Done |
| HW-228 | Story | Achievements: for companions, sets, shrines and the bestiary | 1 | Done |
| HW-229 | Bug | Supplies were listed and sold one at a time; a full bag refused a chest’s gold; Starleaf could only be bought singly; digging at the cap didn’t say what the experience became | 2 | Done |

## Acceptance criteria

**HW-220.** *As a player, I want some company on the road.*
- Whistles: 20% of treasure chests, 12% of named creatures (that zone's companion), and one a day from the peddler for 600 gold. They can be traded and mailed. Learned companions are saved; everyone nearby sees yours. Purely for show.

**HW-221.** Two pieces: +4% health. Three: +4% damage too. Dungeon, raid, world-boss and trophy Epics have no sets. Zone and forged sets do keep their bonus in dungeons and raids.

**HW-222.** *As a player, I want a reason to leave the road.*
- One fixed place per zone, over 70 paces from the named creature's lair. Not in combat. The first visit gives discovery experience. The free edition has the shrines of its two zones.

**HW-223.** Uncommon gives 2 ore, Rare 4, Epic 7, forged gear 3, plus half the ore tempered into it. Worn and kept gear is refused, and nothing is broken down if the ore wouldn't fit. Forged gear always gives back less than it took.

**HW-224.** The pack goes by the host computer's date and the customer's level. Gear costs three times what a merchant pays for it, and a map 60 gold plus 10 a level.

**HW-225.** Forty-five kinds. Only creatures in the open count, and the bonus only applies there, so dungeons and raids are unchanged.

**HW-226.** Five outfits of up to 20 letters. Pieces that aren't in your bags are named and skipped.

**HW-227.** 5 gold and 60 experience per level of the boss; not raids. A dungeon too far beneath you doesn't use up the day.

**HW-228.** Field Notes, Nothing Left to Learn, All of a Piece, Small Company, A Following and Every Flame.

**HW-229.** Bugs, described in the changelog.

## Progress log
- **2026-12-24, loop 1:** all ten items. `npm run check` and `npm test` pass (259).
- **Browser check** (throwaway `DATA_DIR`, headless Chrome in a cloud workspace, software rendering): a shrine and its blessing, a companion following, the character sheet, the bestiary, salvage in the bags, the shrine on the map, the peddler's pack and the Sell tab. The snow cub was a fox that came out orange, so it's now a wolf cub. Buying from the peddler, salvaging and changing outfits weren't clicked through there; the server side of each has tests.

  ![A shrine in the Stillwood, with a companion](sprint-30-shrine.jpg)

  ![The peddler's pack](sprint-30-peddler.jpg)

  ![The bestiary](sprint-30-bestiary.jpg)

## Review
- **Delivered:** 32 of 32 points.

## Retrospective
- **Went well:** the bestiary stays out of dungeons and boss treasure has no sets, so this sprint adds little to the raid tuning HW-104 has to do.
- **To improve:** set bonuses, prices and salvage amounts come from arithmetic, not play.
