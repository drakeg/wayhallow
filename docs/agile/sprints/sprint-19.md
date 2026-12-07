# Sprint 19: Polish, part 2 (light and sky)

- **Dates:** 2026-12-02 → 2026-12-09
- **Goal:** The world feels alive through the day: a real sky, a sun that moves, dawn, dusk and moonlit nights.
- **Release:** v0.29.0

| ID | Story | Points | Status |
|---|---|---|---|
| HW-152 | Sky dome and a shared day and night cycle | 5 | Done |
| HW-110 | New beast models to replace the recoloured foxes | 5 | Done (original, built in code; v0.29.1) |
| HW-154 | Animal pack models for wolves, hounds and cats | 2 | Done (v0.29.2) |
| HW-153 | Flaky test: "lava burns anyone who wades into the Cinder Pools" fails now and then | 1 | Backlog |

## Acceptance criteria

**HW-152: Day and night.** *As a player, I want the sky and light to change through the day, so that the world feels alive.*
- A day lasts 48 minutes and follows the server's clock, so everyone in a world sees the same time of day.
- A sky dome blends from the horizon (matched to the fog, so the land fades into it) to a deeper colour overhead, with a sun disc and glow by day, and a moon and stars by night.
- The sun rises in the east and sets in the west; at night the moon lights the world from the other side, so shadows still fall. Nights are dark blue but playable.
- Each zone keeps its own air (ash in the Emberwaste, gloom in the Gloamwood, violet in Starfall Reach); the time of day tints it.
- Dungeons are unchanged: they have their own lighting.

## Progress log
- **2026-12-02:** built `public/sky.js` (pure timing and colours, plus the dome shader) and wired it into the world's air. Rendered dawn, noon, dusk and night in Chromium and retuned: the first pass was washed out at dawn and too bright at night.

![Dawn, noon, dusk and night](sprint-19-sky.jpg)
- **2026-12-06:** the CC0 model sites (and the Product Owner's Mac shell) can't reach the internet, so HW-110 is built as original creatures in code: wolf, boar, bear, big cat and lizard, each with a trot, tail sway, lunge and fall. Nineteen creature types now use them; the fox stays as the mount. Rendered in Chromium; tails and the lizard's stance fixed after the first look.

![The five new beasts](sprint-19-beasts.jpg)
- **2026-12-06:** the Product Owner supplied three Quaternius animal packs (CC0). The wolf, dog and cat were converted from FBX with FBX2glTF, compressed with meshopt (42–50 KB each), measured and rendered to set scale and facing, and now drive ten creature types (HW-154). The pig has no walk cycle, so boars stay built in code; bears and lizards aren't in the packs.

## Review
*(At the end of the sprint.)*

## Retrospective
*(At the end of the sprint.)*
