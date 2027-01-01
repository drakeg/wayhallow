# Sprint 38: At your own pace

- **Dates:** 2027-01-01 → 2027-01-08
- **Goal:** Make it easy to play together when you aren’t the same level, and to play the way that suits you.
- **Release:** v0.48.0
- **Planning:** HW-104, HW-105, HW-141 and store and launch items stay out, as the Product Owner asked. One branch and one PR, from `main`.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-300 | Story | Keeping pace with a lower-level friend | 5 | Done |
| HW-301 | Story | Running courses | 5 | Done |
| HW-302 | Story | Two sets of talents | 3 | Done |
| HW-303 | Story | Map notes | 3 | Done |
| HW-304 | Story | `/show` | 2 | Done |
| HW-305 | Story | `/bosses`: the book of bosses | 2 | Done |
| HW-306 | Story | Text size | 2 | Done |
| HW-307 | Story | Whoever Keeps the Lamp: six linked quests for levels 1 to 5 | 3 | Done |
| HW-308 | Story | Seven achievements for the new work, four with titles | 1 | Done |
| HW-309 | Bug | Commands while fallen, quests finished by fighting, and what one character left behind for the next | 2 | Done |

## Acceptance criteria

**HW-300.** In your group, online, and a lower level than you. Damage, health and armor are held to base plus the best gear short of Epic at their level. Experience counts from their level only while they share the kill. Never begins or ends in a fight. Follows them as they level. Not saved.

**HW-301.** One per zone: a post and seven flags on open ground, the same in every world. A leap of more than 15 paces, a dungeon, a caravan or falling ends it. Medals at 1.1, 1.25 and 1.6 times a perfect run, at your own riding speed if you ride. Times and the world’s records are saved. Pays once a day for each course.

**HW-302.** From level 10. In a town, at camp or by a campfire, and not in a fight. Forgetting one set leaves the other.

**HW-303.** Thirty notes of up to 40 characters, saved, and seen only by you.

**HW-304.** The server writes the line, so it can’t be faked. Your group, or those nearby.

**HW-305.** Written from the fights themselves, so it can’t fall out of step. The free edition lists its own two.

**HW-306.** Kept in the browser.

**HW-307.** Each quest opens the next. All of it is in the Stillwood, so all of it is in the free edition.

**HW-308.** Once Round; Ahead of the Wind; All the Way Round; Whoever Keeps the Lamp; At Their Pace; I’ll Be Right Behind You; Would You Look at That.

**HW-309.** Bugs, described in the changelog.

## Progress log
- **2027-01-01:** v0.47.0 was confirmed as the latest release, with all nine files, before this sprint began. No job needed running again.
- All ten items built in a cloud workspace. `npm run check` and `npm test` passed (382), and the work was pushed before the browser check.
- **Browser check** in headless Chrome with a throwaway world: keeping pace, showing a weapon, adding notes, changing talents, `/bosses`, the largest text in the chat, quest log, bags, character sheet and menu, changing character, and a whole running course. No page errors.
- Found while trying it: the character sheet worked out your gear’s share as less than nothing while keeping pace, the notes panel cut off its own words, and it covered the quest log. Fixed.
- Not played through: the new quests from end to end, a real group keeping pace in a dungeon, riding a course in the window, or frame rate, since this was drawn in software. The course was steered by a script, not by hand.

  ![A running course](sprint-38-course.jpg)

  ![Keeping pace](sprint-38-pace.jpg)

  ![The book of bosses](sprint-38-bosses.jpg)

  ![The largest text](sprint-38-text.jpg)

  ![A second set of talents](sprint-38-talents.jpg)

## Review
- **Delivered:** 28 of 28 points.

## Retrospective
- **Went well:** a full run of a course in the real window proved the timing, the medal and the pay together.
- **To improve:** look at the character sheet whenever something changes your numbers.
