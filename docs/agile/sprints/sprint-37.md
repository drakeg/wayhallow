# Sprint 37: Name your price

- **Dates:** 2027-01-01 → 2027-01-08
- **Goal:** Give what you find a worth to other people, and make the game fit the person playing it.
- **Release:** v0.47.0
- **Planning:** HW-104, HW-105, HW-141 and store and launch items stay out, as the Product Owner asked. One branch and one PR, from `main`.

| ID | Type | Story | Points | Status |
|---|---|---|---|---|
| HW-290 | Story | The market: sell to anyone, at your own price | 5 | Done |
| HW-291 | Story | Your own keys | 5 | Done |
| HW-292 | Story | Rich seams and full blooms | 3 | Done |
| HW-293 | Story | Telling blows from named creatures | 3 | Done |
| HW-294 | Story | The Last Eight Bars: six linked quests for levels 6 to 10 | 3 | Done |
| HW-295 | Story | `/spoils`: what’s out there to win | 2 | Done |
| HW-296 | Story | Photographs | 2 | Done |
| HW-297 | Story | Mail, all at once | 1 | Done |
| HW-298 | Story | Seven achievements for the new work, four with titles | 1 | Done |
| HW-299 | Bug | ⌘ and Ctrl shortcuts, folded chat, `/ignore` and letters, full mailboxes, sunken warning rings, the letter form | 3 | Done |

## Acceptance criteria

**HW-290.** At any merchant. Twelve things each, three days, up to 100,000 gold, 5% kept. Supplies by up to 20 at a time. Nothing worn, kept or won from a boss. Room is checked before gold moves. Saved. Sent only when asked for, sixty at a time, so it doesn’t slow every update.

**HW-291.** Kept in the browser. Two things never share a key, and nothing is left without one. Arrows, Enter, Esc, Tab, Num Lock and F1 to F5 can’t be moved.

**HW-292.** One in 25, rolled as it regrows. Saved, and spent once it’s worked. It has dice of its own, so it doesn’t disturb the world’s.

**HW-293.** First after five seconds, then every nine, with 1.9 seconds’ warning and a ring 3.6 paces from middle to edge. Nothing lands if the creature is dead, running home or stunned.

**HW-294.** Each quest opens the next. The third is Gorran Blackhook in the Barrow of Harrow Hill.

**HW-295.** Bags and vault both count. The free edition lists only what’s inside its borders.

**HW-296.** Names and signs are left out of the picture. It ends by itself if you’re in a fight or fall.

**HW-297.** With a full bag you still get the gold and whatever fits.

**HW-298.** Not Where You Left Me; Light on Your Feet; The Last Eight Bars; More Where That Came From; An Eye for It; Just What I Was After; Name Your Price.

**HW-299.** Bugs, described in the changelog.

## Progress log
- **2027-01-01:** v0.46.0 was confirmed as the latest release, with all nine files, before this sprint began. No job needed running again.
- All ten items built in a cloud workspace. `npm run check` and `npm test` passed (364), and the work was pushed before the browser check.
- **Browser check** in headless Chrome with a throwaway world: buying, selling and searching at the market; taking all the mail and sending a letter; changing, swapping and cancelling keys; `/spoils`; a rich seam and a full bloom; `/photo` and the saved picture; a telling blow; and Tilda Crewe’s first quest. No page errors.
- Found while trying it: in a small window, **Enter** didn’t reach the folded chat, so a command typed there set off the game’s keys. Fixed.
- Not played through: the new quests from end to end with the dungeon, how telling blows feel at each level, or frame rate, since this was drawn in software. The picture was saved from a browser, not from the desktop app.

  ![The market](sprint-37-market.jpg)

  ![Your own keys](sprint-37-keys.jpg)

  ![A rich seam and a full bloom](sprint-37-rich.jpg)

  ![What’s out there to win](sprint-37-spoils.jpg)

  ![Taking a photograph](sprint-37-photo.jpg)

  ![Tilda Crewe in Harrowford](sprint-37-tilda.jpg)

## Review
- **Delivered:** 28 of 28 points. Merged as #59 and released as v0.47.0 on 2027-01-01, with all nine downloads.

## Retrospective
- **Went well:** the release was checked as soon as the last sprint was merged.
- **To improve:** try new windows at a small size as well as a large one.
