// The zone ledger (HW-236): what there is to do in each zone, and what you've done. Shared by the
// server (which pays for a finished zone) and the client (which shows it).
import { ZONES } from "./terrain.js";
import { NAMED } from "./named.js";
import { PAGES } from "./journal.js";
import { SHRINE_NAMES } from "./shrines.js";
import { companionOf } from "./companions.js";
import { BESTIARY, rankFor, slain } from "./bestiary.js";

export const ledgerGold = (zone) => 100 + ZONES[zone].levels[1] * 20;
// `p.shrines` is a record by zone on the server and a list of those found on the client.
const foundShrine = (p, zone) => (Array.isArray(p.shrines) ? p.shrines.some((s) => s.name === SHRINE_NAMES[zone]) : !!p.shrines?.[zone]);
export function ledger(p, zone) {
  const named = NAMED.find((n) => n.zone === zone),
    pet = companionOf(zone),
    pages = PAGES.filter((g) => g.zone === zone),
    kinds = BESTIARY.filter((b) => b.zone === zone),
    line = (text, have, goal = 1) => ({ text, have: Math.min(have, goal), goal, done: have >= goal });
  return [
    line("Set foot here", Number(!!p.explored?.includes(ZONES[zone].name))),
    line("Find the wayside shrine", Number(foundShrine(p, zone))),
    line(`Bring down ${named.name}`, Number((p.tally?.[`named:${named.id}`] ?? 0) > 0)),
    line(`Win over a ${pet.name.toLowerCase()}`, Number(!!p.companions?.includes(pet.id))),
    line("Find the surveyor’s pages", pages.filter((g) => p.pages?.includes(g.id)).length, pages.length),
    line("Become Familiar with its creatures", kinds.filter((b) => rankFor(slain(p, b.kind))).length, kinds.length),
  ];
}
export const zoneDone = (p, zone) => ledger(p, zone).every((l) => l.done);
