// Standing (HW-260): every town, and Wayfarer's Camp, remembers what you've done for it. Quests, parcels,
// strays, trials and bounties all count towards the place they help.
import { NPCS, QUESTS } from "./content.js";
import { PLACES, RANKS, placeInZone, placeOf, rankAt, standingOf, standingText } from "../public/standing.js";

export const STANDING = { quest: 15, daily: 8, weekly: 20, parcel: 12, stray: 10, trial: 8, bounty: 5, order: 5, course: 5 };
const questWorth = (q) => (q.daily ? STANDING.daily : q.weekly ? STANDING.weekly : STANDING.quest);
// The place a quest is handed in.
const questPlace = (q) => placeOf(NPCS.find((n) => n.id === (q.deliver?.to ?? q.npc)));
export function gainStanding(world, p, place, n, now) {
  const at = PLACES.find((x) => x.id === place);
  if (!at) return;
  const before = rankAt(standingOf(p, place));
  (p.standing ??= {})[place] = standingOf(p, place) + n;
  const rank = rankAt(p.standing[place]);
  if (rank > before) world.system(p, `You are now ${RANKS[rank].name} in ${at.name}: its merchants and caravan take ${Math.round(RANKS[rank].off * 100)}% off for you.`, now);
}
export const questStanding = (world, p, q, now) => gainStanding(world, p, questPlace(q), questWorth(q), now);
export const zoneStanding = (world, p, zone, kind, now) => gainStanding(world, p, placeInZone(zone).id, STANDING[kind], now);
// Characters from before the towns kept count are credited for the quests they've finished and the
// strays they've walked home.
export function pastStanding(p) {
  if (p.standing) return;
  p.standing = {};
  const add = (place, n) => (p.standing[place] = (p.standing[place] ?? 0) + n);
  for (const [id, q] of Object.entries(p.quests ?? {})) if (q.status === "complete" && QUESTS[id]) add(questPlace(QUESTS[id]), questWorth(QUESTS[id]));
  for (const x of PLACES) if (p.tally?.[`stray:${x.zone}`]) add(x.id, p.tally[`stray:${x.zone}`] * STANDING.stray);
}
// /standing: how you stand everywhere.
export function listStanding(world, p, now) {
  const list = PLACES.filter((x) => !world.demo || world.demo.zones.includes(x.zone));
  world.system(p, "How you stand:", now);
  for (const x of list) world.system(p, `${x.name}: ${standingText(p, x.id)}`, now);
  return { standing: Object.fromEntries(list.map((x) => [x.id, standingOf(p, x.id)])) };
}
