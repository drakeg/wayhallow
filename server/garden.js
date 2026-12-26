// The camp garden (HW-253). Give a bed one herb from your pouch, and six hours later, online or not, it
// gives several back. Beds are your own: nobody else can pick them.
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
import { GARDEN, gardenYield } from "../public/garden.js";
import { surplus } from "./commerce.js";
import { count as tally } from "./achievements.js";

const isHerb = (kind) => typeof kind === "string" && Object.hasOwn(REAGENTS, kind) && !REAGENTS[kind].type;
export function gardenAct(world, p, a, now, fail) {
  const npc = world.npcs.find((n) => n.id === p.talkedNpc && n.garden);
  fail(!npc || Math.hypot(p.x - npc.x, p.z - npc.z) > 4.5, "Speak to Posy Underhill at Wayfarer’s Camp.");
  fail(!p.professions.herbalism, "Learn Herbalism from Herbalist Mira first.");
  const beds = (p.garden ??= []);
  if (a.op === "plant") {
    fail(!isHerb(a.kind), "Choose a herb from your pouch.");
    fail(beds.length >= GARDEN.beds, "All your beds are full.");
    fail(surplus(p, a.kind) < 1, `You have no ${REAGENTS[a.kind].name} to spare.`);
    p.materials[a.kind]--;
    beds.push({ kind: a.kind, readyAt: now + GARDEN.time });
    return { message: `Planted ${REAGENTS[a.kind].name}. It’ll be ready in ${GARDEN.time / 3600000} hours.` };
  }
  fail(a.op !== "pick", "Choose plant or pick.");
  const ready = beds.filter((b) => b.readyAt <= now);
  fail(!ready.length, "Nothing’s ready yet.");
  const got = {},
    left = [];
  for (const b of beds) {
    const n = gardenYield(p.professions.herbalism);
    // A bed that won't fit in the pouch waits: nothing is wasted.
    if (b.readyAt > now || p.materials[b.kind] + n > POUCH_LIMIT) {
      left.push(b);
      continue;
    }
    p.materials[b.kind] += n;
    got[b.kind] = (got[b.kind] ?? 0) + n;
    tally(p, "gardened", n);
  }
  fail(!Object.keys(got).length, "Your pouch is too full to pick them.");
  p.garden = left;
  return { message: `Picked ${Object.entries(got).map(([k, n]) => `${REAGENTS[k].name} ×${n}`).join(", ")}.` };
}
// What Posy tells you about your beds.
export const gardenView = (p, now) => ({
  known: !!p.professions.herbalism,
  size: GARDEN.beds,
  gives: gardenYield(p.professions.herbalism ?? 0),
  beds: (p.garden ?? []).map((b) => ({ ...b, ready: b.readyAt <= now })),
  herbs: Object.keys(REAGENTS).filter((k) => isHerb(k) && surplus(p, k) > 0).map((kind) => ({ kind, have: surplus(p, kind) })),
});
