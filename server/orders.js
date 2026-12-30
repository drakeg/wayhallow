// The order book (HW-273): once a day, Quartermaster Hanne Birk at camp wants something made from each
// craft you know, within your skill. She pays three times what a merchant would, and a little over.
import { NPCS, ITEMS, addExperience, questDay } from "./content.js";
import { PRICES, RECIPES, SMITH_RECIPES } from "./commerce.js";
import { COOK_RECIPES } from "./cooking.js";
import { REAGENTS } from "../public/reagents.js";
import { WATERS } from "../public/fishing.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { zoneAt } from "../public/world-config.js";
import { dayNumber } from "../public/stirring.js";
import { STANDING, gainStanding } from "./standing.js";
import { count as tally } from "./achievements.js";

export const ORDER = { near: 4, count: 4, gold: (sell, n) => sell * n * 3 + 5, xp: (level) => 40 + level * 18 };
export const ORDER_CRAFTS = [
  { id: "alchemy", name: "Alchemy", recipes: RECIPES, needs: "herbs" },
  { id: "blacksmithing", name: "Blacksmithing", recipes: SMITH_RECIPES, needs: "ores" },
  { id: "cooking", name: "Cooking", recipes: COOK_RECIPES, needs: "fish" },
];
const CLERK = NPCS.find((n) => n.orders);
// The free edition never asks for what grows, lies or swims beyond its borders.
function found(world, kind) {
  if (!world.demo) return true;
  const { type, zone, zones = [zone] } = REAGENTS[kind],
    where = type === "fish" ? WATERS.filter((w) => w.fish === kind).map((w) => zoneAt(w.x, w.z)) : zones;
  return where.some((z) => world.demo.zones.includes(z));
}
export function orderFor(world, p, craft, now) {
  const skill = p.professions[craft.id] ?? 0,
    list = Object.entries(craft.recipes)
      .filter(([, r]) => r.skill <= skill && Object.keys(r[craft.needs]).every((k) => found(world, k)))
      .sort(([a, x], [b, y]) => x.skill - y.skill || a.localeCompare(b))
      .slice(-ORDER.near);
  if (!skill || !list.length) return null;
  const [template] = list[dayNumber(now) % list.length],
    n = ITEMS[template].slot === "consumable" ? ORDER.count : 1;
  return { craft: craft.id, template, n, gold: ORDER.gold(PRICES[template][1], n), xp: ORDER.xp(p.level), done: false };
}
// Today's page of the book: written the first time you look, so practice during the day doesn't change it.
export function ordersToday(world, p, now) {
  if (p.orders?.day !== questDay(now)) p.orders = { day: questDay(now), list: [] };
  for (const c of ORDER_CRAFTS) {
    if (p.orders.list.some((o) => o.craft === c.id)) continue;
    const o = orderFor(world, p, c, now);
    if (o) p.orders.list.push(o);
  }
  return p.orders.list;
}
// What you could hand over: nothing you're wearing, keeping, or have worked on.
const stock = (p, template) => p.inventory.filter((i) => i.template === template && !i.keep && !i.temper && !i.jewel && !Object.values(p.equipment).includes(i.id));
export const ordersView = (world, p, now) => ordersToday(world, p, now).map((o) => ({ ...o, name: ITEMS[o.template].name, craftName: ORDER_CRAFTS.find((c) => c.id === o.craft).name, have: Math.min(o.n, stock(p, o.template).length) }));

export function fillOrder(world, p, a, now, fail) {
  fail(p.instance || p.talkedNpc !== CLERK.id || Math.hypot(p.x - CLERK.x, p.z - CLERK.z) > 4.5, `Speak to ${CLERK.name} at Wayfarer’s Camp.`);
  const o = ordersToday(world, p, now).find((o) => o.craft === a.craft);
  fail(!o, "There’s no order like that in the book.");
  fail(o.done, "That order’s filled. There’ll be another tomorrow.");
  const { name } = ITEMS[o.template],
    goods = stock(p, o.template).slice(0, o.n);
  fail(goods.length < o.n, `The order is for ${o.n > 1 ? `${o.n} × ` : ""}${name}. You have ${goods.length} to spare.`);
  const gone = new Set(goods),
    capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap;
  p.inventory = p.inventory.filter((i) => !gone.has(i));
  o.done = true;
  p.coins += o.gold;
  const spare = addExperience(p, o.xp, world.levelCap);
  tally(p, "orders");
  gainStanding(world, p, "camp", STANDING.order, now);
  return { message: `Order filled: ${o.gold + spare} gold${capped ? "" : ` and ${o.xp} experience`}.` };
}
// /orders: today's page, from anywhere.
export function listOrders(world, p, now) {
  const list = ordersView(world, p, now);
  world.system(p, list.length ? `Today’s orders, for ${CLERK.name} at Wayfarer’s Camp:` : `Learn Alchemy, Blacksmithing or Cooking, and ${CLERK.name} at Wayfarer’s Camp will have an order for you each day.`, now);
  for (const o of list) world.system(p, `${o.done ? "✓" : "–"} ${o.name}: ${o.done ? "filled" : `${o.have} / ${o.n}`} · ${o.craftName} · ${o.gold} gold`, now);
  return { orders: list };
}
