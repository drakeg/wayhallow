# Sprint 32: After dark

- **Dates:** 2026-12-25 → 2027-01-01
- **Goal:** Something new to do on foot, in town, underground and as a guild, and a reason to be out at night.
- **Release:** v0.42.0
- **Planning:** HW-104, HW-105, HW-141 and store and launch items stay out, as the Product Owner asked. One branch and one PR.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-240 | Story | Strays: somebody lost in every zone each day, to walk home on foot | 5 | Done |
| HW-241 | Story | Gems: three kinds in three grades, one set in each piece of gear | 5 | Done |
| HW-242 | Story | The heaviest fish: every catch is weighed, with your best and the world’s in `/records` | 2 | Done |
| HW-243 | Story | After dark: creatures pay 25% more at night, and notice you from further off | 2 | Done |
| HW-244 | Story | Omens: the deep descent changes each week, with a purse for the first clear | 3 | Done |
| HW-245 | Story | Best times: how long each dungeon took you, in `/times` | 2 | Done |
| HW-246 | Story | The guild’s work: one shared task a week, sized to the guild | 5 | Done |
| HW-247 | Story | `/ping`: mark where you stand on your group’s maps | 2 | Done |
| HW-248 | Story | Eight achievements for the new work, three with titles | 1 | Done |
| HW-249 | Bug | You could swing from the saddle or a caravan, and pick herbs from either; GitHub’s “latest release” had fallen back to v0.38.0; two tests depended on luck or the hour | 2 | Done |

## Acceptance criteria

**HW-240.** One stray a zone, the same place for everyone, 130 to 330 paces from town, moving each day. One follows you at a time, and each can be seen home once a day. Riding, a caravan, a waystone, a dungeon or dying loses them, and they wait where they were found. Pays 15 gold plus 4 for each level of the zone’s top level. The free edition has the two in its zones.

**HW-241.** One gem a piece. Rough gems fit any gear, cut ones level 15 and up, flawless ones level 28 and up. Setting costs 10, 40 or 120 gold. An 8% chance from each vein, of the grade that suits the ore. Gear with a gem isn’t sold or salvaged as spare.

**HW-242.** Weights are in pounds and most catches are small. The first of a kind isn’t announced. Records are saved with the world.

**HW-243.** Night is when the sky says it is: half of each 48-minute day. Not in dungeons, and not the world boss. Everyone online is told at dusk and dawn.

**HW-244.** Four omens in turn, changing on Mondays, on deep copies only.

**HW-245.** Timed from the copy being made to its final boss falling. Deep and ordinary times are kept apart.

**HW-246.** Three kinds of work in turn. The goal is fixed when the week’s work begins and grows with up to ten members. Paid once, to members who did at least their share, online or not.

**HW-247.** Out in the open only, once every three seconds, for one minute.

**HW-248.** This Way Home, Nobody Left Out, Night Work, Read the Signs, Quicker This Time, Well Set, This Big and Many Hands.

**HW-249.** Bugs, described in the changelog. The release fix takes effect when v0.42.0 is published.

## Progress log
- **2026-12-25:** all ten items. `npm run check` and `npm test` pass (288), in the cloud workspace on Node 22 and on the Product Owner’s MacBook Air on Node 26.
- **Browser check** on that Mac, in headless Chrome with a throwaway world: finding a stray and being followed, bringing them home, setting a gem, the guild window, the omen in the Dungeon Finder, a group mark on the map, and entering a deep Hollow Crypt. No page errors, and about 60 frames a second in the crypt. This isn’t the busy-zone measurement HW-105 asks for.
- The one fish cast in that check got away, so weights and records are covered by tests only.
- Not played through: a long walk home among creatures, or a deep boss under each omen. The numbers come from arithmetic, not play.
- The release workflow’s new “latest” step hasn’t run yet: it first runs when this merges.

  ![A stray by Miller’s Pond](sprint-32-stray.jpg)

  ![Setting a gem](sprint-32-gems.jpg)

  ![The guild’s work](sprint-32-guild.jpg)

  ![A mark on the group’s map](sprint-32-ping.jpg)

## Review
- **Delivered:** 29 of 29 points.

## Retrospective
- **Went well:** a question from the Product Owner about downloads turned up the “latest release” bug.
- **To improve:** night makes some rewards depend on the clock, so tests about gold or experience should fix the time or turn night off.
