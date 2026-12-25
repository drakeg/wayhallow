# Sprint 31: The surveyor’s road

- **Dates:** 2026-12-25 → 2027-01-01
- **Goal:** Reasons to walk every zone, a daily errand at any level, and something new to fight at the cap.
- **Release:** v0.41.0
- **Planning:** HW-104, HW-105, HW-141 and store and launch items stay out, as the Product Owner asked. One branch and one PR.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-230 | Story | The surveyor’s journal: two lost pages in every zone, telling one story | 5 | Done |
| HW-231 | Story | The bounty board: three notices a day at camp, matched to your level | 3 | Done |
| HW-232 | Story | Swift riding: a second riding lesson from level 25 | 2 | Done |
| HW-233 | Story | The deep descent: any dungeon raised to level 35, with a tempered Epic at the end | 5 | Done |
| HW-234 | Story | Ashen war bands: raiders who plant a banner in a zone until somebody breaks it | 5 | Done |
| HW-235 | Story | Gestures: `/wave`, `/bow` and nine more, acted out | 2 | Done |
| HW-236 | Story | The zone ledger: what’s left to do in each zone, and gold for finishing | 3 | Done |
| HW-237 | Story | Store everything: empty your pouch into the vault in one go | 1 | Done |
| HW-238 | Story | Ten achievements for the new work, four with titles | 1 | Done |
| HW-239 | Bug | Whispers couldn’t reach names with spaces; bosses who call three helpers got two; the Stillwood’s starter creatures never stirred; Elowen’s quest counted creatures from anywhere; you could eat in the saddle | 2 | Done |

## Acceptance criteria

**HW-230.** Twenty-two pages in fixed places, over 70 paces from lairs, 40 from shrines and 90 from each other. Each gives experience once. The free edition has the four in its zones.

**HW-231.** Three different kinds, eight of each, from zones that suit the customer’s level. Only creatures in the open count. Notices are fixed when taken and change at midnight, host time.

**HW-232.** Level 25, 600 gold, after the first lesson. Twice walking pace (the first lesson gives 1.6 times).

**HW-233.** Not raids, and not a dungeon the Finder queued. Everything is level 35, the boss 37. Nobody under 35 can enter a deep copy. Each dungeon counts once towards the achievements.

**HW-234.** The first comes 8 minutes after the server starts, then 25 minutes after the last one ended. A captain and six raiders, spread out so one adventurer can draw them off singly. They leave after 20 minutes unless they’re fighting. Bands aren’t saved.

**HW-235.** Seen by your faction within 18 paces. Ignored players stay hidden.

**HW-236.** Six lines a zone. A finished zone pays 100 gold plus 20 for each level of its top level, once.

**HW-237.** Keeps the four Starleaf an active quest needs, and stops at the vault’s limit of 500 of each.

**HW-238.** Loose Leaves, The Last Page, On the Board, Broken Banner, No Quarter Given, Deeper Still, No Floor Below, Local Knowledge, The Whole of the Land and Wind at Your Back.

**HW-239.** Bugs, described in the changelog.

## Progress log
- **2026-12-25, loop 1:** all ten items. `npm run check` and `npm test` pass (274), in the cloud workspace on Node 22 and on the Product Owner’s MacBook Air (M2) on Node 26.
- **Browser check** on that Mac, in headless Chrome with a throwaway world: taking bounties, learning swift riding, picking up a page, two gestures, a war band and its flag on the map, the Zones and Journal tabs, storing everything, and entering a deep Hollow Crypt. No page errors, and about 60 frames a second inside the crypt. This isn’t the busy-zone measurement HW-105 asks for.
- **Loop 2:** paid bounties were taking up the objectives list, so it now shows unpaid ones only. The same browser run passed again on the Mac with it in.
- Fixed a flaky test from Sprint 29: a chest’s 20% chance of a whistle, added in Sprint 30, could give it a third item.
- Not played through: a whole war band or a deep boss fight. Tests cover their rules and rewards, not how hard they feel.

  ![A loose page in the Amber Downs](sprint-31-page.jpg)

  ![The bounty board](sprint-31-board.jpg)

  ![A war band on the map](sprint-31-map.jpg)

  ![The zone ledger](sprint-31-zones.jpg)

## Review
- **Delivered:** 29 of 29 points.

## Retrospective
- **Went well:** the browser check on a real graphics card took a minute and a half, and caught the crowded objectives list.
- **To improve:** the third helper makes Ossian, Corundra and Vulcaris harder than they have been, so HW-104’s tuning should start from there. War band and deep boss numbers come from arithmetic, not play.
