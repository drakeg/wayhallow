# Sprint 24: Life at the level cap

- **Dates:** 2026-12-19 → 2026-12-26
- **Goal:** Give a level-35 character something to come back for every day, and tidy the rough edges the new cap left.
- **Release:** v0.34.0
- **Planning:** HW-104 (playtest the raids) and HW-105 (frame rate on real machines) need real players and hardware, and HW-141 needs a real graphics card, so they wait. Store and launch items wait for the Product Owner. The Product Owner asked for one big batch: content, features and fixes together, on one branch and one PR. A pass over the cap found experience going to waste at level 35, nothing repeatable to do there, and Brightcairn's caravan master without a name.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-165 | Story | Three achievements for the new cap | 1 | Done |
| HW-166 | Story | `/roll`: dice the server rolls, shown to your group | 2 | Done |
| HW-167 | Story | `/who`: your faction's adventurers online | 2 | Done |
| HW-168 | Story | Experience becomes gold at the cap | 2 | Done |
| HW-169 | Story | The Cairn’s Watch: a daily quest in Brightcairn | 3 | Done |
| HW-170 | Bug | Brightcairn's caravan master had no name | 1 | Done |
| HW-171 | Story | Cut Back the Glass: a daily Heartglass Delve quest | 2 | Done |

## Acceptance criteria

**HW-165.** *As a player at the cap, I want goals for it.*
- *Shard-Tempered:* reach level 35 (title “the Tempered”). *Every Root and Branch:* a talent at all four tiers. *Friend of the Cairn:* Brightcairn's four quests and one day of the Cairn’s Watch.

**HW-166.** *As a group, we want a fair way to settle who gets loot.*
- `/roll` rolls 1–100 and `/roll N` rolls 1–N (2 to 1,000,000). The server rolls; the group sees it, or the same-faction players within 18 paces when you're alone. One roll every 1.5 seconds.

**HW-167.** *As a player, I want to see who's on.*
- `/who` lists online adventurers of your faction (up to 40, highest level first) with level, class and place, and says how many more there are.

**HW-168.** *As a level-35 player, I don't want experience to vanish.*
- At the true cap, every 100 experience becomes 1 gold, with the remainder carried over; creature kills, quests, discoveries and the Dungeon Finder satchel all say gold, not experience. The free edition (cap 10) is unchanged.

**HW-169.** *As a level-35 player, I want something to do each day.*
- Watch-warden Ebba Lusk in Brightcairn offers the Cairn’s Watch at level 35: ten Shardfields creatures for 450 gold and 6,000 experience (60 gold at the cap). Once handed in, it's offered again the next day by the host computer's date, and the dialogue says “Done for today · back tomorrow” until then.

**HW-170.** *As a traveller, I want to know who drives my wagon.*
- Every caravan master has a name; Brightcairn's is Sella Brack.

**HW-171.** *As a level-35 group, we want a reason to run the Delve again.*
- Cutter Aldo Penn in Brightcairn offers Cut Back the Glass once a day at level 35: defeat Corundra in the Heartglass Delve, for 600 gold and 9,000 experience.

## Progress log
- **2026-12-19, loop 1:** achievements, the caravan name, experience to gold, the Cairn’s Watch, `/who` and `/roll`. `npm run check` and `npm test` pass (183).
- **2026-12-19, loop 2:** the Delve daily; a browser check found discoveries at level 35 still said “+550 experience”, so they now show gold too, with a test. 184 checks pass.
- **Browser checks** (fresh `DATA_DIR`, headless Chrome):

  `/who` and `/roll` in chat:

  ![/who and /roll in chat](sprint-24-who-roll.jpg)

  The Cairn’s Watch after it's handed in for the day, with Sella Brack named at the caravan:

  ![The Cairn's Watch dialogue](sprint-24-cairn-watch.jpg)

## Review
- **Delivered:** 13 of 13 points.

## Retrospective
- **Went well:** a big batch kept the loop fast; the browser pass caught a leftover message the tests missed.
- **To improve:** the browser check had to replace the client's 5-second request timeout in the headless harness, because software rendering starves the page. The level-35 content still hasn't been played by people (HW-104).
