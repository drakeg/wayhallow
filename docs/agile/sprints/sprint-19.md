# Sprint 19: Polish, part 2 (light and sky)

- **Dates:** 2026-12-02 → 2026-12-09
- **Goal:** The world feels alive through the day: a real sky, a sun that moves, dawn, dusk and moonlit nights.
- **Release:** v0.29.0

| ID | Story | Points | Status |
|---|---|---|---|
| HW-152 | Sky dome and a shared day and night cycle | 5 | Done |
| HW-110 | New beast models to replace the recoloured foxes | 5 | Done (original, built in code; v0.29.1) |
| HW-154 | Animal pack models for wolves, hounds and cats | 2 | Done (v0.29.2) |
| HW-153 | Flaky test: "lava burns anyone who wades into the Cinder Pools" fails now and then | 1 | Done |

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

- **2026-12-09:** HW-153: roaming Emberwaste creatures sometimes bit the hero during the shore check. The test now clears creatures first; 40 runs in a row pass.

## Review
- **Delivered:** 13 of 13 points. A shared day and night with a real sky (v0.29.0); new creatures built in code (v0.29.1); the Product Owner's Quaternius animal packs for wolves, hounds and cats (v0.29.2); a flaky test fixed.
- **Also shipped this sprint:** v0.28.1 (Hearthwild saves come across) and v0.28.2 (smooth movement), both from Product Owner reports.
- **Waiting on the Product Owner:** whether his world came back, whether movement now feels smooth, and the world boss check (HW-141).

## Retrospective
- **Went well:** small render harnesses (a page that draws just the sky, or just the beasts) gave quick visual checks on the slow build machine, where the full game is too slow to drive.
- **To improve:** test the rename migration against a real first launch, not only stubs: the folder-exists case slipped through. Ask for assets as chat attachments straight away; the Mac's Downloads folder wasn't readable from the session.
- **Next:** Sprint 20 is the store launch, waiting on where the paid edition is sold; meanwhile, polish (the horse as a mount, creature sounds).
