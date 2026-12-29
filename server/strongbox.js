// Strongboxes (HW-263): one in each dungeon (not the raids), somewhere different every day and the same
// for everyone. Each person can open each dungeon's once a day, when nothing near it is left to object.
import { randomUUID } from "node:crypto";
import { cellsOf, dungeonOf, walkableIn } from "../public/dungeon-layout.js";
import { STRONGBOX_REACH } from "../public/strongbox.js";
import { dayNumber } from "../public/stirring.js";
import { DEEP, toWorld } from "./crypt.js";
import { seeded } from "./named.js";
import { gemFor } from "./gems.js";
import { itemName, questDay } from "./content.js";
import { slotsUsed } from "./commerce.js";
import { count as tally } from "./achievements.js";

export const STRONGBOX = { rare: 0.35, clear: 12, gold: (level) => 25 + level * 6 };
export function boxSpot(d, now) {
  const cells = cellsOf(d).filter((c) => walkableIn(d, c.x, c.z) && Math.hypot(c.x - d.entry.x, c.z - d.entry.z) > 14 && Math.hypot(c.x - d.boss.x, c.z - d.boss.z) > 7),
    r = seeded(dayNumber(now) * 131 + [...d.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 1e6, 7));
  // The generator's first few numbers follow the seed too closely, so they're thrown away.
  for (let i = 0; i < 4; i++) r();
  return cells[Math.floor(r() * cells.length)];
}
const opened = (p, id, now) => p.strongboxes?.day === questDay(now) && p.strongboxes.ids.includes(id);
// The one in the dungeon you're in, if it's still shut to you.
export function strongboxes(world, p, range, now) {
  const d = p.instance && dungeonOf(p.instance);
  if (!d || d.raid || opened(p, d.id, now)) return [];
  const { x, z } = boxSpot(d, now),
    at = toWorld(x, z, d);
  return Math.hypot(at.x - p.x, at.z - p.z) < range ? [{ id: `strongbox-${d.id}`, ...at }] : [];
}
export function openStrongbox(world, p, now, fail) {
  const [box] = strongboxes(world, p, STRONGBOX_REACH, now);
  fail(!box, "There’s no strongbox within reach.");
  fail((p.combatUntil ?? 0) > now, "Finish the fight first.");
  fail(world.enemiesFor(p).some((e) => e.hp > 0 && Math.hypot(e.x - box.x, e.z - box.z) < STRONGBOX.clear), "Something close by is still guarding it.");
  const d = dungeonOf(p.instance),
    level = world.crypts.instances.get(p.instance)?.deep ? DEEP.level : d.levels[1],
    item = world.random() < STRONGBOX.rare ? { id: randomUUID(), template: world.zoneRare({ level }) } : gemFor(world, level),
    gold = STRONGBOX.gold(level);
  fail(slotsUsed({ inventory: [...p.inventory, item] }) > 60, "Make some room in your bags first.");
  if (p.strongboxes?.day !== questDay(now)) p.strongboxes = { day: questDay(now), ids: [] };
  p.strongboxes.ids.push(d.id);
  p.inventory.push(item);
  p.coins += gold;
  if (!p.tally?.[`strongbox:${d.id}`]) tally(p, "strongboxKinds");
  tally(p, `strongbox:${d.id}`);
  return { message: `The lock gives: ${gold} gold and ${itemName(item)}.` };
}
