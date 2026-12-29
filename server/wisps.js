// Wisps (HW-265). Out in the open after dark, a pale light may turn up and want following. It's yours
// alone. Catch it up and it drifts on; after the fifth time it settles on something worth having.
import { randomUUID } from "node:crypto";
import { ZONES, dryLand, inSanctuary, zoneAt } from "../public/world-config.js";
import { MAX_LEVEL, insideHouse } from "../public/terrain.js";
import { TREASURE } from "./treasure.js";
import { addExperience, questDay } from "./content.js";
import { slotsUsed } from "./commerce.js";
import { count as tally } from "./achievements.js";

export const WISP = { chance: 1 / 90, perDay: 3, hops: 5, near: 4, step: 18, lost: 60, map: 0.25, gold: (zone) => 20 + ZONES[zone].levels[1] * 4, xp: (level) => 50 + level * 22 };
const today = (p, now) => (p.wisps?.day === questDay(now) ? p.wisps.n : 0);
// Dry ground about a step away, turning gently from the way it was going.
function drift(world, from, turn) {
  for (let i = 0; i < 16; i++) {
    const a = turn + (world.wispRandom() - 0.5) * (1.2 + i * 0.35),
      x = from.x + Math.cos(a) * WISP.step,
      z = from.z + Math.sin(a) * WISP.step;
    if (dryLand(x, z) && !insideHouse(x, z) && (!world.demo || world.demo.zones.includes(zoneAt(x, z)))) return { x, z, turn: a };
  }
  return null;
}
export const wispView = (p) => (p.wisp ? { x: p.wisp.x, z: p.wisp.z, hop: p.wisp.hop, of: WISP.hops } : null);
// Once a second for everyone online.
export function tickWisp(world, p, now) {
  const w = p.wisp;
  if (!w) {
    if (!world.isNight(now) || p.instance || p.dead || p.travel || p.mounted || inSanctuary(p) || (p.combatUntil ?? 0) > now || today(p, now) >= WISP.perDay) return;
    if (world.wispRandom() >= WISP.chance) return;
    const at = drift(world, p, world.wispRandom() * Math.PI * 2);
    if (!at) return;
    p.wisps = { day: questDay(now), n: today(p, now) + 1 };
    p.wisp = { ...at, hop: 0 };
    return world.system(p, "A pale light bobs at the edge of your sight. It seems to want following.", now);
  }
  const why = !world.isNight(now) ? "with the dawn" : p.instance || p.travel || p.dead || Math.hypot(p.x - w.x, p.z - w.z) > WISP.lost ? "behind you" : null;
  if (why) {
    p.wisp = null;
    return world.system(p, `The pale light goes out ${why}.`, now);
  }
  if (Math.hypot(p.x - w.x, p.z - w.z) > WISP.near) return;
  const next = w.hop + 1 < WISP.hops ? drift(world, w, w.turn) : null;
  if (next) return void (p.wisp = { ...next, hop: w.hop + 1 });
  p.wisp = null;
  const zone = zoneAt(p.x, p.z),
    gold = WISP.gold(zone),
    xp = WISP.xp(Math.min(ZONES[zone].levels[1], p.level + 3)),
    capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap,
    map = world.wispRandom() < WISP.map && slotsUsed(p, TREASURE.map) <= 60;
  p.coins += gold;
  if (map) p.inventory.push({ id: randomUUID(), template: TREASURE.map });
  const spare = addExperience(p, xp, world.levelCap);
  tally(p, "wisps");
  world.system(p, `The light settles in the grass and goes out. Beneath it: ${gold + spare} gold${map ? ", and a weathered map" : ""}${capped ? "" : ` (+${xp} experience)`}.`, now);
}
