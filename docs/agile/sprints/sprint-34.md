# Sprint 34: Good standing

- **Dates:** 2026-12-28 → 2027-01-04
- **Goal:** A world that knows who you are: towns that remember you, more to do on the road between them, and better ways to play side by side.
- **Release:** v0.44.0
- **Planning:** HW-104, HW-105, HW-141 and store and launch items stay out, as the Product Owner asked. One branch and one PR, from `main`.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-260 | Story | Standing: every town remembers what you do for it, and charges you less | 5 | Done |
| HW-261 | Story | Parcels: three a day to carry between towns, for full pay if you take them yourself | 3 | Done |
| HW-262 | Story | Practice posts at Wayfarer’s Camp, read out by the fight meter | 3 | Done |
| HW-263 | Story | Strongboxes: one hidden in every dungeon, moving each day | 3 | Done |
| HW-264 | Story | Shared meals: a meal by a campfire feeds your group too | 2 | Done |
| HW-265 | Story | Wisps: lights to follow after dark | 5 | Done |
| HW-266 | Story | What the Glass Remembers: six linked quests for levels 29 to 35 | 3 | Done |
| HW-267 | Story | `/assist` and `/follow` | 2 | Done |
| HW-268 | Story | Nine achievements for the new work, five with titles | 1 | Done |
| HW-269 | Bug | Damage numbers ignored shields; a shield outlived its owner; dungeon bosses were sized for group members who were offline | 2 | Done |

## Acceptance criteria

**HW-260.** Eleven places. Quest 15, weekly 20, parcel 12, stray 10, daily 8, trial 8, bounty 5, for the place where it’s handed in or the zone’s town. Ranks at 60, 200, 500 and 1,000 points take 5, 10, 15 and 20% off what that place’s merchants and caravan charge. Not Starleaf, the peddler, lessons or anything else. Nothing can be bought and sold back at a profit. Characters from earlier versions are credited once, for finished quests and strays.

**HW-261.** From any caravan master, one at a time, three a day. It goes to one of the three nearest towns whose zone starts no more than a level above you. Pays 10 gold, plus 1 for every 15 paces of road, plus 3 a level of the zone. Half if you’re carried: more than 30 paces in a second, or on a caravan. Dungeons on the way are fine. Saved.

**HW-262.** Inside the camp, where nothing will join in. No threat, experience, loot or bestiary. Damage over time works on them. The fight meter reports eight seconds after the last blow. Not saved.

**HW-263.** Not in raids. The same place for everybody each day, away from the entrance and the boss. Nothing alive within 12 paces. 25 gold plus 6 a level, and a Rare (35%) or a gem. Level 35 rewards on the deep descent. A full bag costs you nothing.

**HW-264.** Group members within seven paces of you and out of combat, of the level the meal asks for, unless they’ve had better.

**HW-265.** On average a minute and a half of being out on foot at night. Yours alone. Five hops of 18 paces, over dry land. It goes out if you’re 60 paces off, ride a caravan, fall, go underground, or the sun comes up.

**HW-266.** Each quest opens the next; the fifth is Corundra in the Heartglass Delve.

**HW-267.** `/assist` works within 60 paces. Following ends when you move, attack, talk, eat, fish or use your waystone.

**HW-268.** They Know Your Name, A Chair by Every Fire, Signed For, Whatever the Weather, What Have We Here, No Lock Too Deep, Follow the Light, What the Glass Remembers and Enough for Everyone.

**HW-269.** Bugs, described in the changelog.

## Progress log
- **2026-12-28:** all ten items. `npm run check` and `npm test` pass (321) on the Product Owner’s MacBook Air, Node 26. CI runs them on Node 22 and 26.
- **Browser check** on that Mac, in headless Chrome with a throwaway world and two players: a practice post, a shop with a discount, taking a parcel, the Zones tab, a whole wisp, `/follow`, a shared meal, `/assist` and a strongbox. No page errors.
- Changed after trying it: the practice posts first stood where the Stillwood’s creatures wander, so practising got you attacked. Following someone made you stand up from your meal. Some dungeons’ strongboxes never moved, because their seeds were too large.
- Sprint 33’s PR (#55) was merged into Sprint 32’s branch just before that was merged to `main` (#54), so both arrived together and were released as v0.43.0. There’s no separate v0.42.0 release.
- Not played through: the new quests from end to end, a parcel carried the whole way in the browser, or a raid sized for the players who are online.

  ![A practice post](sprint-34-post.jpg)

  ![A discount at the provisioner’s](sprint-34-shop.jpg)

  ![A parcel from the caravan master](sprint-34-parcel.jpg)

  ![A wisp (lit as day, to show it clearly)](sprint-34-wisp.jpg)

  ![A strongbox in the Barrow of Harrow Hill](sprint-34-strongbox.jpg)

## Review
- **Delivered:** 29 of 29 points. Merged as #56 and released as v0.44.0 on 2026-12-28.

## Retrospective
- **Went well:** two players in one browser run found a bug that no single-player test would have.
- **To improve:** seeds made from names should be kept small; a test now checks that daily places really move.
