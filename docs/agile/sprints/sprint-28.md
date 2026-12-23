# Sprint 28: By the water

- **Dates:** 2026-12-22 → 2026-12-29
- **Goal:** Give players something to do between fights, fill the gaps in the levelling dailies, and make bags and groups less fiddly.
- **Release:** v0.38.0
- **Planning:** HW-104, HW-105 and HW-141 still need real players and hardware, and store and launch items wait for the Product Owner, so this sprint's stories are new. One branch and one PR, with no testing on either Mac, as the Product Owner asked. Reading the client for these stories found the bugs in HW-209.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-200 | Story | Fishing: a profession for every pond, lake and mere, with nine fish and a daily quest | 5 | Done |
| HW-201 | Story | Cooking: fish become meals that leave you well fed for half an hour | 5 | Done |
| HW-202 | Story | Four more levelling dailies: Keep the Dykes, Clear the Pass, Hold the Ash Line and Watch the Wells, from levels 10, 16, 20 and 25 | 2 | Done |
| HW-203 | Story | Craft in batches of up to 20 | 2 | Done |
| HW-204 | Story | Mark gear to keep, so it can’t be sold, mailed or traded by mistake | 2 | Done |
| HW-205 | Story | Share a quest with your group, from the quest log or `/share` | 3 | Done |
| HW-206 | Story | Achievements for fishing and cooking | 1 | Done |
| HW-207 | Story | Lairs on the map for named creatures you’ve brought down, and what each lake holds | 2 | Done |
| HW-208 | Story | Take off gear without replacing it | 1 | Done |
| HW-209 | Bug | Stacks counted as separate items when looting or taking mail; every herb was described as Starleaf; deliveries pointed back to their giver | 2 | Done |

## Acceptance criteria

**HW-200.** *As a player, I want a quiet way to earn something between fights.*
- Every body of water except the lava has one kind of fish and a skill it asks for (1 to 75). A cast takes 5 to 9 seconds; 15% get away, and skill sometimes lands two. Moving, fighting or being hit reels the line in.
- The Day's Catch: five fish of any kind, once a day, from level 3 (35 gold, 150 experience). In the free edition.

**HW-201.** *As a player, I want my catch to be useful.*
- Nine meals, each worth more than the fish in it. Sitting over one for 8 seconds gives extra health and damage for 30 minutes. It's saved with the world. One meal's effect at a time; a new meal replaces the last.
- Meals have a level, so they can't be handed down to a new character early.

**HW-202.** *As a levelling player, I want a daily wherever I am.*
- Reedwatch (level 10: 110 gold, 650 experience), Cragmoor Hold (16: 190, 1,250), Cinderhold (20: 235, 1,700) and Sunmere (25: 300, 2,400), each for eight creatures of the zone.

**HW-203.** *As a crafter, I want to make a stack in one go.*
- 1 to 20 at a time, for all three crafts. All of a batch is made, or none of it.

**HW-204.** *As a player, I want to be sure I won't sell the wrong thing.*
- Marked gear is refused by merchants (including “Sell all”), mail and trades. The mark is saved.

**HW-205.** *As a group member, I want us on the same quest.*
- Members within 40 paces who can take the quest get a popup for 60 seconds. Level and chain rules still apply. The sharer hears who was asked, who can't take it, and each answer.

**HW-206.** Camp Cook (25 meals), One of Each (all nine fish), Master Angler and Master Cook (skill 100, with titles).

**HW-207.** Lairs show only for named creatures the character has brought down.

**HW-208.** The bags' Equipped button becomes Take off.

**HW-209.** Bugs, described in the changelog.

## Progress log
- **2026-12-22, loop 1:** all ten items. `npm run check` and `npm test` pass (229).
- A test in `tests/interest.test.js` failed once in a full run and couldn't be reproduced in 150 more tries. It now uses a fixed layout; the cause wasn't found.
- **Browser check** (throwaway `DATA_DIR`, headless Chrome in a cloud workspace, software rendering): casting a line, accepting a shared quest, the bags' new buttons and pouch descriptions, cooking a batch, and a lair on the map. It found that the client dropped the cooking recipes, now fixed. The lake labels and the merchant's marked rows weren't opened there.

  ![Fishing at Stillwater Pond](sprint-28-fishing.jpg)

  ![Cooking in batches](sprint-28-cooking.jpg)

## Review
- **Delivered:** 25 of 25 points.

## Retrospective
- **Went well:** fish live in the same pouch as herbs and ore, so selling and saving them needed no new code.
- **To improve:** there's no fishing pose or rod yet, and meal bonuses come from arithmetic, not play.
