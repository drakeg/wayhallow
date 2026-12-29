// Standing (HW-260): how well each town knows you, and what that takes off its prices. Shared by the
// server (which keeps count) and the client (shop prices and the Zones tab).
import { TOWNS, zoneAt } from "./terrain.js";

export const PLACES = [{ id: "camp", name: "Wayfarer’s Camp", zone: "stillwood" }, ...TOWNS.map(({ id, name, zone }) => ({ id, name, zone }))];
export const placeById = (id) => PLACES.find((p) => p.id === id) ?? null;
export const placeInZone = (zone) => PLACES.find((p) => p.zone === zone) ?? PLACES[0];
export const RANKS = [
  { name: "Stranger", at: 0, off: 0 },
  { name: "Known", at: 60, off: 0.05 },
  { name: "Trusted", at: 200, off: 0.1 },
  { name: "Honoured", at: 500, off: 0.15 },
  { name: "Kin", at: 1000, off: 0.2 },
];
export const rankAt = (points = 0) => RANKS.findLastIndex((r) => points >= r.at);
export const standingOf = (p, place) => p.standing?.[place] ?? 0;
// How many places know you at least this well.
export const placesAt = (p, rank) => PLACES.filter((x) => rankAt(standingOf(p, x.id)) >= rank).length;
// What a merchant or caravan master there asks of you. Never less than 1 gold.
export const priceFor = (price, p, place) => Math.max(1, Math.round(price * (1 - RANKS[rankAt(standingOf(p, place))].off)));
// The place somebody speaks for: their own town, or the town of the zone they stand in.
export const placeOf = (npc) => npc?.town ?? placeInZone(zoneAt(npc?.x ?? 0, npc?.z ?? 0)).id;
export function standingText(p, place) {
  const points = standingOf(p, place),
    i = rankAt(points),
    next = RANKS[i + 1];
  return `${RANKS[i].name}${RANKS[i].off ? ` · ${Math.round(RANKS[i].off * 100)}% off` : ""}${next ? ` · ${points} / ${next.at}` : ""}`;
}
