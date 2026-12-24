// The peddler (HW-224): a different pack every day. Three pieces of Rare gear near your level, a
// treasure map and a companion's whistle, one of each to a customer. He charges for the privilege.
import { randomUUID } from "node:crypto";
import { ITEMS, NPCS, isGear, questDay } from "./content.js";
import { PRICES, slotsUsed } from "./commerce.js";
import { COMPANIONS } from "../public/companions.js";
import { WHISTLE } from "./companions.js";
import { TREASURE } from "./treasure.js";
import { MAIL } from "./mail.js";

const PEDDLER = NPCS.find((n) => n.peddler);
const near = (p) => !p.instance && Math.hypot(p.x - PEDDLER.x, p.z - PEDDLER.z) <= MAIL.mailboxRange;
const dayNumber = (now) => {
  const d = new Date(now);
  return Math.max(0, Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)) || 0;
};
const rares = Object.keys(ITEMS)
  .filter((k) => ITEMS[k].rarity === "Rare" && isGear(ITEMS[k]) && !ITEMS[k].crafted)
  .sort((a, b) => ITEMS[b].level - ITEMS[a].level || a.localeCompare(b));
// The day's pack for this customer: [{ template, price, sold }].
export function wares(world, p, now) {
  const day = dayNumber(now),
    // The nine best Rares they could wear (three sets' worth), or the lowest there are.
    fit = rares.filter((k) => ITEMS[k].level <= Math.max(3, p.level)).slice(0, 9),
    gear = [];
  // Steps of 4 through nine never repeat within a day, and shift from one day to the next.
  for (let i = 0; gear.length < Math.min(3, fit.length); i++) {
    const k = fit[(day * 5 + i * 4) % fit.length];
    if (!gear.includes(k)) gear.push(k);
    else if (i > 20) gear.push(fit.find((f) => !gear.includes(f)));
  }
  const pets = COMPANIONS.filter((c) => !world.demo || world.demo.zones.includes(c.zone)),
    bought = p.peddler?.day === questDay(now) ? p.peddler.bought : [];
  return [
    ...gear.map((template) => ({ template, price: Math.max(60, PRICES[template][1] * 3) })),
    { template: TREASURE.map, price: 60 + p.level * 10 },
    { template: pets[day % pets.length].whistle, price: WHISTLE.price },
  ].map((w) => ({ ...w, sold: bought.includes(w.template) }));
}
export const waresView = (world, p, now) => (near(p) ? wares(world, p, now).map((w) => ({ ...ITEMS[w.template], ...w })) : null);
export function peddle(world, p, a, now, fail) {
  fail(!near(p), "Find the peddler at Wayfarer’s Camp.");
  const w = wares(world, p, now).find((w) => w.template === a.template);
  fail(!w, "That isn’t in today’s pack.");
  fail(w.sold, "You’ve bought that today. He’ll have something else tomorrow.");
  fail(p.coins < w.price, "Not enough gold.");
  fail(slotsUsed(p, w.template) > 60, "Your bag is full.");
  p.coins -= w.price;
  p.inventory.push({ id: randomUUID(), template: w.template });
  if (p.peddler?.day !== questDay(now)) p.peddler = { day: questDay(now), bought: [] };
  p.peddler.bought.push(w.template);
  return { message: `Bought ${ITEMS[w.template].name} for ${w.price} gold.` };
}
