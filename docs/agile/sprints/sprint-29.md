# Sprint 29: Under the ✕

- **Dates:** 2026-12-24 → 2026-12-31
- **Goal:** Give players a reason to wander, somewhere to keep what they find, and something to do with ore, herbs and gold at every level.
- **Release:** v0.39.0
- **Planning:** HW-104, HW-105 and HW-141 still need real players and hardware, and store and launch items wait for the Product Owner, so this sprint's stories are new. One branch and one PR, with no testing on either Mac, as the Product Owner asked.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-210 | Story | Treasure maps: found on creatures and in fishing lines; read one, find the ✕ and dig up a chest | 5 | Done |
| HW-211 | Story | The vault: forty slots of storage, plus 500 of each herb, ore and fish, at every merchant | 5 | Done |
| HW-212 | Story | Tempering: blacksmiths work gear up to +3 for ore and gold | 5 | Done |
| HW-213 | Story | Alchemy to the cap: two new draughts, and five philtres that last half an hour | 3 | Done |
| HW-214 | Story | Forged charms: one for every ore | 2 | Done |
| HW-215 | Story | The stirring lands: two zones a day where creatures give 50% more experience and gold | 3 | Done |
| HW-216 | Story | Work at camp: daily quests for gathering herbs and mining ore, and a weekly for three named creatures | 3 | Done |
| HW-217 | Story | Buy supplies five or twenty at a time | 1 | Done |
| HW-218 | Story | Achievements for treasure and tempering | 1 | Done |
| HW-219 | Bug | Buying back overfilled a full bag; forged gear dropped from creatures; food and drink restored “undefined health” in the shop; every herb was announced as Starleaf when picked; coin-only chests read badly; marked gear was offered for mail and trades | 2 | Done |

## Acceptance criteria

**HW-210.** *As a player, I want a reason to go somewhere I wouldn't have.*
- Maps drop from 2% of creatures in the open that still give experience, 30% of named creatures and 40% of fished-up purses. Reading one picks a zone near the reader's level (the free edition stays in its zones) and open ground in it. One map at a time, saved with the world.
- Digging needs you within 5 paces and out of combat. The chest is the digger's alone, for ten minutes: a Rare for the top of the zone's levels, a draught, and 40 gold plus 8 per level.

**HW-211.** *As a gatherer, I want to keep more than my bags hold.*
- Open at any merchant. Draughts, food and maps move as whole stacks. Worn gear can't be stored; marked gear can. Starleaf for the active quest stays in the pouch.

**HW-212.** *As a smith, I want a use for ore at every level.*
- Three steps, 4% each, costing 3, 6 and 9 ore of the piece's level and 4 gold per level per step. It never fails. The temper survives trades, mail, the vault and buyback, and tempered gear is left out of “Sell all”.

**HW-213.** *As an alchemist, I want the last two zones' herbs to be worth picking.*
- Every new brew sells for more than its herbs. One philtre at a time, not in combat, with a level to drink it. Saved with the world.

**HW-214.** Seven charms, at the same levels and skills as each ore's other gear.

**HW-215.** *As a player, I want a different place to be each day.*
- One of the four inner zones and one of the six outer ones, by the host computer's date; the free edition picks one of its two. It applies to creatures in the open, not in dungeons, and not to the world boss.

**HW-216.** Fill the Satchel (level 4: 40 gold, 200 experience), Tally the Ore (level 7: 75, 400) and Three Names (weekly, level 8: 300, 1,400). The herbs and ore are the player's to keep.

**HW-217.** Up to 20 of a supply at once, all or nothing.

**HW-218.** Under the ✕, Spade and Lantern (10 treasures, with a title) and Fine Edge (+3).

**HW-219.** Bugs, described in the changelog.

## Progress log
- **2026-12-24, loop 1:** all ten items. `npm run check` and `npm test` pass (245). The older tests also pass with every zone forced to stir, so none depends on the day it runs.
- **Browser check** (throwaway `DATA_DIR`, headless Chrome in a cloud workspace, software rendering): tempering from the bags, the vault, the shop, the new recipes, the ✕ on the map, and digging up a chest. Philtres, the camp's new quests and the stirring labels on the map weren't opened there; the server side of each has tests.

  ![A treasure map's ✕, ready to dig](sprint-29-dig.jpg)

  ![Tempering a sabre](sprint-29-temper.jpg)

  ![The vault](sprint-29-vault.jpg)

## Review
- **Delivered:** 30 of 30 points.

## Retrospective
- **Went well:** gear already travelled as whole items through mail and trades, so a temper needed no new save format.
- **To improve:** drop rates, treasure rewards and the 4% steps come from arithmetic, not play. Tempered raid gear makes the raids a little easier, so HW-104 should be played with it in mind.
