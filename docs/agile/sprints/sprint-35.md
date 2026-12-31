# Sprint 35: One for another

- **Dates:** 2026-12-28 → 2027-01-04
- **Goal:** More that people can do for each other, and more to do on the middle of the road.
- **Release:** v0.45.0
- **Planning:** HW-104, HW-105, HW-141 and store and launch items stay out, as the Product Owner asked. One branch and one PR, from `main`.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-270 | Story | Healing others: a druid’s heals can go to anyone in the group | 5 | Done |
| HW-271 | Story | Helping up the fallen, once the fight is over | 3 | Done |
| HW-272 | Story | The guild vault: shared slots, pouch and purse, by rank | 5 | Done |
| HW-273 | Story | The order book: a daily order for each craft you know | 3 | Done |
| HW-274 | Story | Lanterns to carry after dark and underground | 2 | Done |
| HW-275 | Story | The Drowned Bell: six linked quests for levels 11 to 20 | 3 | Done |
| HW-276 | Story | Everything at once: one press gathers all your loot close by | 1 | Done |
| HW-277 | Story | The lead passes on when a group’s leader has gone | 1 | Done |
| HW-278 | Story | Seven achievements for the new work, four with titles | 1 | Done |
| HW-279 | Bug | The fallen never quite fell; poisons brought creatures after your spirit; dying halved a parcel’s pay | 2 | Done |

## Acceptance criteria

**HW-270.** Mending, Wild bloom and Verdant tide only; other classes’ healing stays their own. Online members of your group, alive, in the same place and within 25 paces. A refusal costs no mana. Healing somebody draws half its value as threat from whatever is fighting them. With nobody chosen, nothing changes.

**HW-271.** Same faction, within four paces, five seconds, 35% health, where they lie. Not while you or anyone in your group close by is in combat. Moving, a fight, or their spirit leaving stops it.

**HW-272.** Sixty slots, 999 of each herb, ore and fish, and gold. Initiates only put in. Members take goods. Officers and the Guild Master also take gold. Supplies move twenty at a time. The last thirty changes are kept, and ten are shown. Nothing marked to keep, worn, or from a dungeon, raid or world boss. The last member can’t leave, and nobody can disband, until it’s empty. Saved.

**HW-273.** One order a day for each of Alchemy, Blacksmithing and Cooking you know, from the four hardest recipes you can make. Four of anything that stacks, or one piece of gear. Set the first time you look each day. In the free edition, only what can be made from its own zones. Never takes anything worn, kept, tempered or set with a gem.

**HW-274.** Remembered between visits. At most two real lights are drawn, for you and whoever is nearest, so the cost doesn’t grow with the crowd.

**HW-275.** Each quest opens the next. The second is Mother Sallow in the Drowned Chapel and the fourth is Hrimgar in Glassmere Depths.

**HW-276.** Yours only, in the same place, within eight paces. With a full bag you still get all the gold and whatever fits.

**HW-277.** Two minutes away, then whoever online has been in the group longest. It waits if nobody is online.

**HW-278.** On Your Feet; Nobody Left Behind; Lost, and Still Ringing; Made to Order; By Appointment; Somebody Else’s Bruises; Into the Common Pot.

**HW-279.** Bugs, described in the changelog.

## Progress log
- **2026-12-28:** all ten items built. `npm run check` and `npm test` passed (335) on the Product Owner’s MacBook Air.
- **Browser check** on that Mac, in headless Chrome with a throwaway world and two players: healing by click and by key, helping someone up, picking up three piles at once, filling an order, the guild vault from both ranks, lanterns at night, and Nan Aldous’s first quest. No page errors.
- Changed after trying it: the quartermaster first stood in a tent. The lanterns were far too bright. The looted-items message listed the same thing three times. The fallen were still half standing, which turned out to be an old bug in how animations blend.
- **2026-12-29:** the Mac went offline before the work was committed, so the same changes were applied again to a fresh clone in a cloud workspace, tested there on Node 22, and pushed from it. A second browser run there, without drawing the scene (no graphics card), passed for healing, lanterns, helping up, the order book and the guild purse. The screenshots are from the Mac.
- Not played through: the new quests from end to end with their dungeons, or healing in a real dungeon fight with friends.

  ![A druid heals somebody in their group](sprint-35-heal.jpg)

  ![Helping someone up](sprint-35-raise.jpg)

  ![The order book](sprint-35-orders.jpg)

  ![The guild vault](sprint-35-vault.jpg)

  ![Lanterns after dark](sprint-35-lantern.jpg)

  ![Nan Aldous in Reedwatch](sprint-35-bell.jpg)

## Review
- **Delivered:** 26 of 26 points. Merged as #57 on 2026-12-30 and released as v0.45.0 on 2026-12-31. The first release run failed because GitHub never found it a Mac to build on; running the failed job again was enough.

## Retrospective
- **Went well:** giving people a reason to look at the fallen showed a bug that had been there since the characters were first animated.
- **To improve:** commit and push as soon as the tests pass, before the screenshots and docs.
