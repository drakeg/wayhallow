// Salvaging (HW-223): any blacksmith can break gear down for ore of its level, to forge or temper with.
import { ITEMS, isGear, itemName } from "./content.js";
import { spareGear } from "./commerce.js";
import { SMITH_TIERS } from "./content-world.js";
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
import { GEMS } from "../public/gems.js";
import { randomUUID } from "node:crypto";
import { count as tally } from "./achievements.js";

const YIELD = { Uncommon: 2, Rare: 4, Epic: 7 };
// The ore a piece gives, or null when it isn't gear. Half the ore tempered into it comes back too.
export function salvageYield(item) {
  const def = ITEMS[item?.template];
  if (!isGear(def)) return null;
  const tier = SMITH_TIERS.filter((t) => t.level <= def.level).at(-1) ?? SMITH_TIERS[0],
    t = item.temper ?? 0;
  // Forged gear gives back less than it took, so there's nothing to gain from forging to salvage.
  return { ore: tier.ore, count: (def.crafted ? 3 : (YIELD[def.rarity] ?? 1)) + Math.floor((3 * t * (t + 1)) / 4) };
}
export function salvage(world, p, a, fail) {
  fail(!p.professions.blacksmithing, "Learn Blacksmithing from Smith Bran at camp first.");
  const list = a.spare ? spareGear(p) : p.inventory.filter((i) => i.id === a.item);
  fail(!list.length, a.spare ? "You have no spare Uncommon gear to salvage." : "That item is not in your bag.");
  if (!a.spare) {
    const [item] = list;
    fail(!isGear(ITEMS[item.template]), "Only gear can be salvaged.");
    fail(Object.values(p.equipment).includes(item.id), "Take that off before you salvage it.");
    fail(item.keep, "You’ve marked that to keep. Unmark it in your bags first.");
  }
  const got = {};
  for (const i of list) {
    const y = salvageYield(i);
    got[y.ore] = (got[y.ore] ?? 0) + y.count;
  }
  // All or nothing, so no ore is lost to a full pouch.
  for (const [ore, n] of Object.entries(got)) fail(p.materials[ore] + n > POUCH_LIMIT, `Your pouch can’t hold ${n} more ${REAGENTS[ore].name}.`);
  for (const [ore, n] of Object.entries(got)) p.materials[ore] += n;
  const gone = new Set(list);
  // A set gem comes out whole, into the space the piece leaves (HW-241).
  const gems = list.filter((i) => GEMS[i.jewel]).map((i) => ({ id: randomUUID(), template: i.jewel }));
  p.inventory = [...p.inventory.filter((i) => !gone.has(i)), ...gems];
  tally(p, "salvaged", list.length);
  return { message: `Salvaged ${list.length > 1 ? `${list.length} pieces` : itemName(list[0])}: ${Object.entries(got).map(([ore, n]) => `${REAGENTS[ore].name} ×${n}`).join(", ")}${gems.length ? `, and the ${GEMS[gems[0].template].name.toLowerCase()} set in it` : ""}.` };
}
