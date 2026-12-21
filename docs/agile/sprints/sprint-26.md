# Sprint 26: Old haunts at the cap

- **Dates:** 2026-12-20 → 2026-12-27
- **Goal:** Give level-35 players reasons to go back to older places (the Catacombs, Starfall Reach, the world boss), and round out the social tools with friends, emotes and inspecting.
- **Release:** v0.36.0
- **Planning:** HW-104, HW-105 and HW-141 still need real players and hardware, and store and launch items wait for the Product Owner, so this sprint's stories are new. The Product Owner asked for one big batch on one branch and one PR, and no browser check on either Mac this time. A pass over the quest log found the bug in HW-189.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-181 | Story | Douse the Dark: a Gravelight Catacombs daily | 2 | Done |
| HW-182 | Story | Hold the Reach: a Starfall Reach daily | 2 | Done |
| HW-183 | Story | The Colossus Bounty: a weekly world-boss quest | 3 | Done |
| HW-184 | Story | Tithes Paid achievement | 1 | Done |
| HW-185 | Story | `/friend`, `/friends`, `/unfriend` | 3 | Done |
| HW-186 | Story | `/me` emotes | 1 | Done |
| HW-187 | Story | `/reset` | 1 | Done |
| HW-188 | Story | `/inspect` | 2 | Done |
| HW-189 | Bug | The quest log offered “Find a brambleling” for every quest | 1 | Done |

## Acceptance criteria

**HW-181.** *As a level-35 player, I want a reason to go back to the Catacombs.*
- Candlewright Orla Venn in Lanternwatch offers Douse the Dark once a day at level 35: defeat Ossian in the Gravelight Catacombs, for 550 gold and 8,000 experience.

**HW-182.** *As a level-35 player, I want a daily in Starfall Reach.*
- Skywarden Corin Ashby at Starfall Rest offers Hold the Reach once a day at level 35: ten creatures of Starfall Reach, for 400 gold and 5,500 experience.

**HW-183.** *As a level-35 player, I want the world boss to be worth tracking down each week.*
- Bounty-keeper Rhea Morrow in Brightcairn offers the Colossus Bounty at level 35. It's ready for everyone who earns credit for Gharrowmaw's kill (the same players who get its loot), pays 1,200 gold and 12,000 experience, and is offered again from midnight going into Monday. No new quest giver stands within 2 paces of anyone else.

**HW-184.** *As a player, I want credit for paying every tithe.*
- *Tithes Paid:* complete the Crown’s Tithe, the Spire’s Due and the Colossus Bounty (each at least once).

**HW-185.** *As a player, I want to keep track of people I like playing with.*
- `/friend name` adds an adventurer of your faction (up to 50); `/friends` lists them, online first, with level, class, zone and any `<Away>` or `<Busy>` tag; `/unfriend name` removes one. You can't add yourself, a name that doesn't exist, or the other faction. Friends are told “Your friend X has come online.” when you come back after 15 seconds or more away, unless your guild already told them or they ignore you. The list is saved with the world.

**HW-186.** *As a player, I want to act things out.*
- `/me action` (or `/e`) shows “Name action” in italics to adventurers of your faction within 18 paces, the same reach as say. Ignored players' emotes are hidden.

**HW-187.** *As a player, I want to know when the dailies come back.*
- `/reset` says how long until daily quests (midnight) and weekly quests (midnight going into Monday) reset, by the host computer's clock, to the minute.

**HW-188.** *As a player, I want to see what someone is wearing.*
- `/inspect name` shows an online adventurer within 18 paces (or yourself): level, class, title, guild, and the weapon, chest and charm they have equipped, with rarity and item level.

**HW-189.** *As a player, I want the quest log's button to make sense.*
- The quest log offered “Find a brambleling” for every quest in progress and said “at camp” for every quest giver. Hunts now offer “Find the nearest target” (and say when there's nothing nearby); dungeon, world-boss and delivery quests offer “Where is it?” or “Where do I take it?” and show the objective and area. The starter quest keeps its brambleling button.

## Progress log
- **2026-12-20, loop 1:** all nine items; the new tests passed on the first run. `npm run check` and `npm test` pass (201).
- **Browser check:** skipped at the Product Owner's request this sprint.

## Review
- **Delivered:** 16 of 16 points.

## Retrospective
- **Went well:** the patterns from Sprint 25 (timed quests, chat commands, saved fields) carried straight over.
- **To improve:** nothing has been seen in a browser this sprint; the `/me` style and the quest log's new buttons should be looked at on the next run. The Colossus Bounty hasn't been earned against a live Gharrowmaw (HW-141).
