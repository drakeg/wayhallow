// The bestiary (HW-225): every creature of the open world, and what you've learned from fighting it.
// Each rank adds a little damage against that kind. Shared by the server and the client.
import { BEASTS, UNDEAD, ZONE_CREATURES } from "./creatures.js";

export const BESTIARY_RANKS = [
  { name: "Familiar", kills: 25, bonus: 0.03 },
  { name: "Practised", kills: 100, bonus: 0.06 },
  { name: "Expert", kills: 300, bonus: 0.1 },
];
// Each kind once, under the first zone it lives in.
export const BESTIARY = [];
for (const [zone, list] of Object.entries(ZONE_CREATURES))
  for (const c of zone === "stillwood" ? [...BEASTS, ...UNDEAD] : list)
    if (!BESTIARY.some((b) => b.kind === c.kind)) BESTIARY.push({ ...c, zone });
const KINDS = new Set(BESTIARY.map((b) => b.kind));
export const inBestiary = (kind) => KINDS.has(kind);
export const slain = (p, kind) => p.tally?.[`slain:${kind}`] ?? 0;
export const rankFor = (kills) => BESTIARY_RANKS.filter((r) => kills >= r.kills).at(-1) ?? null;
export const nextRank = (kills) => BESTIARY_RANKS.find((r) => kills < r.kills) ?? null;
export const knownKinds = (p) => BESTIARY.filter((b) => rankFor(slain(p, b.kind))).length;
// How much more damage this adventurer does to a creature out in the open.
export const quarryBonus = (p, e) => (e.instance || !inBestiary(e.kind) ? 0 : (rankFor(slain(p, e.kind))?.bonus ?? 0));
