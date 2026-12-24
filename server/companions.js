// Companions (HW-220): whistles turn up in treasure chests, on named creatures and in the peddler's
// pack. Blow one and that creature is yours to call, for good.
import { randomUUID } from "node:crypto";
import { COMPANION, COMPANIONS, companionOf } from "../public/companions.js";
import { count as tally } from "./achievements.js";

export const WHISTLE = { chest: 0.2, named: 0.12, sell: 60, price: 600 };
export const WHISTLE_ITEMS = Object.fromEntries(
  COMPANIONS.map((c) => [c.whistle, { name: `${c.name} whistle`, slot: "consumable", rarity: "Rare", damage: 0, armor: 0, maxHp: 0, companion: c.id }]),
);
export const WHISTLE_PRICES = Object.fromEntries(COMPANIONS.map((c) => [c.whistle, [null, WHISTLE.sell]]));
// Perhaps a whistle for the creature of this zone.
export const findWhistle = (world, zone, chance) => (companionOf(zone) && world.random() < chance ? [{ id: randomUUID(), template: companionOf(zone).whistle }] : []);

export function blowWhistle(p, item, id, fail) {
  const c = COMPANION[id];
  p.companions ??= [];
  fail(p.companions.includes(id), `${c.name} already comes when you call. Someone else might like the whistle.`);
  p.inventory = p.inventory.filter((i) => i !== item);
  p.companions.push(id);
  p.companion = id;
  tally(p, "companions");
  return { message: `${c.name} trots up and decides to stay. Call it from your character sheet (C) or with /pet.` };
}
// Call one by id or by part of its name, or send it away.
export function callCompanion(p, a, fail) {
  const mine = p.companions ?? [];
  if (a.id === undefined || a.id === null || a.id === "") {
    fail(!p.companion, mine.length ? "Name a companion to call, such as /pet newt." : "You have no companions yet. Their whistles turn up in buried chests, on named creatures and in the peddler’s pack.");
    const { name } = COMPANION[p.companion];
    p.companion = null;
    return { message: `${name} wanders off. It’ll come back when you call.` };
  }
  fail(typeof a.id !== "string" || a.id.length > 40, "Name a companion.");
  const want = a.id.trim().toLowerCase(),
    id = mine.find((m) => m === want) ?? mine.find((m) => COMPANION[m].name.toLowerCase().includes(want));
  fail(!want || !id, "You have no companion by that name.");
  p.companion = id;
  return { message: `${COMPANION[id].name} comes running.` };
}
