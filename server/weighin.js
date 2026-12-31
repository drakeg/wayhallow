// The weigh-in (HW-283): every fish anyone lands is entered in the week's contest. What counts is how big
// it is for its kind, so a great perch beats a middling pike and any water will do. Angler Josse sends
// the prizes by mail when the week turns.
import { randomUUID } from "node:crypto";
import { REAGENTS } from "../public/reagents.js";
import { FISH_WEIGHT } from "../public/fishing.js";
import { TREASURE } from "./treasure.js";
import { questWeek } from "./content.js";
import { count as tally } from "./achievements.js";

export const WEIGH_IN = { shares: [1, 0.6, 0.3], gold: (level) => 40 + level * 6, from: "Angler Josse Tarrow" };
const PLACES = ["first", "second", "third"];
const score = (kind, lb) => lb / FISH_WEIGHT[kind][1];
const ranked = (w) => Object.entries(w?.entries ?? {}).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.score - a.score || a.at - b.at);
const line = (e) => `${e.name}, ${REAGENTS[e.kind].name} at ${e.lb.toFixed(2)} lb (${Math.round(e.score * 100)}% of the biggest they grow)`;

// Opens the week's contest, and closes the last one if its week is over.
export function settleWeighIn(world, now) {
  const week = questWeek(now),
    old = world.weighIn;
  if (old?.week === week) return old;
  world.weighIn = { week, entries: {} };
  const best = ranked(old).filter((e) => world.players.has(e.id)).slice(0, WEIGH_IN.shares.length);
  best.forEach((e, i) => {
    const p = world.players.get(e.id),
      coins = Math.round(WEIGH_IN.gold(p.level) * WEIGH_IN.shares[i]);
    (p.mail ??= []).push({
      id: randomUUID(), from: WEIGH_IN.from, subject: `The weigh-in: ${PLACES[i]} place`, coins,
      body: `Your ${REAGENTS[e.kind].name} came in at ${e.lb.toFixed(2)} lb, and that’s ${PLACES[i]} place. Well fished.${i ? "" : " There’s a map in with the money. I’m no digger."} — Josse`,
      item: i ? null : { id: randomUUID(), template: TREASURE.map }, sentAt: now, read: false,
    });
    tally(p, "weighPlaced");
    if (!i) tally(p, "weighWon");
  });
  if (best.length) for (const q of world.online(now)) world.system(q, `The weigh-in is over. First place: ${line(best[0])}.${best.some((e) => e.id === q.id) ? " Your prize is in the mail." : ""}`, now);
  return world.weighIn;
}
// Called for every fish landed.
export function enterWeighIn(world, p, kind, lb, now) {
  const w = settleWeighIn(world, now),
    s = score(kind, lb);
  if (s <= (w.entries[p.id]?.score ?? 0)) return;
  w.entries[p.id] = { name: p.name, kind, lb, score: s, at: now };
  const place = ranked(w).findIndex((e) => e.id === p.id);
  if (place < PLACES.length) world.system(p, `That puts you in ${PLACES[place]} place in this week’s weigh-in.`, now);
}
export function weighInView(world, p, now) {
  const list = ranked(settleWeighIn(world, now)),
    mine = list.findIndex((e) => e.id === p.id);
  return { top: list.slice(0, 3).map((e, i) => `${i + 1}. ${line(e)}`), mine: mine < 0 ? null : { place: mine + 1, of: list.length, text: line(list[mine]) } };
}
// /weighin: how the week stands.
export function listWeighIn(world, p, now) {
  const v = weighInView(world, p, now);
  world.system(p, v.top.length ? "This week’s weigh-in, by how big each is for its kind:" : "Nobody has landed anything for this week’s weigh-in. The first fish leads.", now);
  for (const t of v.top) world.system(p, t, now);
  if (v.mine?.place > 3) world.system(p, `${v.mine.place}. ${v.mine.text}`, now);
  world.system(p, "Prizes for the first three go out by mail when the week turns, at midnight going into Monday.", now);
  return { weighIn: v };
}
