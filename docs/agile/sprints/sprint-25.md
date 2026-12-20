# Sprint 25: Friends, foes and the weekly raid

- **Dates:** 2026-12-19 → 2026-12-26
- **Goal:** Give level-35 groups a weekly reason to raid, and give players the social tools a busy world needs.
- **Release:** v0.35.0
- **Planning:** HW-104 (playtest the raids), HW-105 (frame rate on real machines) and HW-141 (the world boss on a real graphics card) still need real players and hardware, and store and launch items wait for the Product Owner. The backlog had no other game items, so this sprint's stories are new. The Product Owner asked for one big batch on one branch and one PR. A pass over chat found no way to ignore anyone, answer a whisper quickly or say you're away, and the raids had nothing repeatable at the cap. A pass over saving found spare experience at the cap wasn't written to disk.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-172 | Story | `/ignore` and `/unignore` | 2 | Done |
| HW-173 | Story | `/afk` and `/dnd` | 2 | Done |
| HW-174 | Story | `/r`: reply to your last whisper | 1 | Done |
| HW-175 | Story | `/played` | 2 | Done |
| HW-176 | Story | Keep the Lamps Lit: a Wraithmoor daily | 2 | Done |
| HW-177 | Story | Weekly raid quests | 3 | Done |
| HW-178 | Story | Steady Hands achievement | 1 | Done |
| HW-179 | Story | `/help` | 1 | Done |
| HW-180 | Bug | Spare experience at the cap was lost on a restart | 1 | Done |

## Acceptance criteria

**HW-172.** *As a player, I want to stop hearing from someone.*
- `/ignore name` hides that adventurer's chat, whispers and rolls from you (up to 50 names); their whispers are refused with “isn’t accepting your whispers”. `/unignore name` undoes it, and `/ignore` alone lists the names. You can't ignore yourself or a name that doesn't exist.

**HW-173.** *As a player stepping away, I want people to know.*
- `/afk [message]` and `/dnd [message]` mark you away or busy. Whispers still arrive, and the sender gets your message back. `/who` shows `<Away>` or `<Busy>`. Away ends when you move, speak or come back after 15 seconds offline; busy stays until the same command again. Messages are up to 120 characters.

**HW-174.** *As a player, I want to answer a whisper quickly.*
- `/r message` whispers whoever whispered you last; with nobody to answer, it says so.

**HW-175.** *As a player, I want to know how long I've played.*
- `/played` shows total time and time at this level. Only connected time counts: a gap of 15 seconds or more between requests is time away. Levelling up starts the level count again.

**HW-176.** *As a level-35 player, I want a daily away from the Shardfields.*
- Lamplighter Bess Carrow in Lanternwatch offers Keep the Lamps Lit once a day at level 35: ten Wraithmoor creatures, for 380 gold and 5,000 experience.

**HW-177.** *As a raid, we want a reason to clear each raid every week.*
- Raid-warden Hollis Crane (the Crown’s Tithe, Molten Crown, 1,500 gold) and Spire-scout Neve Holt (the Spire’s Due, Sundered Spire, 1,400 gold) in Brightcairn, at level 35. Each completes when the raid's final boss falls and is offered again from midnight going into Monday, host computer's time. The dialogue says “Done this week · back on Monday” until then. No new quest giver stands within 2 paces of anyone else.

**HW-178.** *As a player, I want credit for showing up.*
- *Steady Hands:* complete 10 daily or weekly quests.

**HW-179.** *As a new player, I want to find the commands.*
- `/help` lists every slash command; an unknown command says “Type /help for the list.”

**HW-180.** *As a level-35 player, I don't want my spare experience to vanish.*
- The experience carried toward the next gold, ignore lists and time played are saved with the world.

## Progress log
- **2026-12-19, loop 1:** all nine items; the new tests passed on the first run. `npm run check` and `npm test` pass (193).
- **Browser check** (fresh `DATA_DIR`, headless Chrome on a Mac): `/help`, `/afk making coffee`, `/who` and `/played` in chat. `/who` shows the `<Away>` tag and `/played` both counts:

  ![/afk, /who and /played in chat](sprint-25-chat.jpg)

## Review
- **Delivered:** 15 of 15 points.

## Retrospective
- **Went well:** one batch again; reading Sprint 24's diff first gave a clear pattern for chat commands and timed quests.
- **To improve:** the headless browser check is slow under software rendering, so chat commands were sent in one go from inside the page. The weekly raid quests haven't been run by a real raid (HW-104).
