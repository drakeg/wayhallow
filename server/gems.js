// Gems (HW-241): miners knock them loose now and then, and war band captains carry one. Anybody can set
// one in a piece of gear; a new gem takes the old one's place, and the old one is lost.
import { randomUUID } from "node:crypto";
import { GEMS, gemsOfGrade, gradeFor } from "../public/gems.js";
import { ITEMS, isGear, itemName, stats } from "./content.js";
import { slotsUsed } from "./commerce.js";
import { count as tally } from "./achievements.js";

export const GEM_CHANCE = 0.08;
export function gemFor(world, level) {
  const list = gemsOfGrade(gradeFor(level));
  return { id: randomUUID(), template: list[Math.floor(world.random() * list.length)].id };
}
// Called for each vein worked; `ore` is the reagent.
const ORE_LEVEL = { copper: 6, iron: 13, emberite: 21, duskiron: 24, sunsteel: 27, starmetal: 30, rosecore: 34 };
export function strikeGem(world, p, ore, luck = 1) {
  // Falling stars shake more of them loose (HW-251).
  if (world.random() >= GEM_CHANCE * luck) return null;
  const gem = gemFor(world, ORE_LEVEL[ore]);
  if (slotsUsed(p, gem.template) > 60) return null;
  p.inventory.push(gem);
  return GEMS[gem.template].name;
}
export function setGem(world, p, a, fail) {
  const item = p.inventory.find((i) => i.id === a.item),
    stone = p.inventory.find((i) => i.id === a.gem),
    gem = Object.hasOwn(GEMS, stone?.template ?? "") ? GEMS[stone.template] : null;
  fail(!item || !isGear(ITEMS[item.template]), "Choose a piece of gear from your bags.");
  fail(!gem, "Choose a gem from your bags.");
  fail(ITEMS[item.template].level < gem.level, `A ${gem.name.toLowerCase()} needs gear of level ${gem.level} or higher.`);
  fail(item.jewel === stone.template, `${itemName(item)} already holds one of those.`);
  fail(p.coins < gem.cost, `Setting this costs ${gem.cost} gold.`);
  p.coins -= gem.cost;
  p.inventory = p.inventory.filter((i) => i !== stone);
  const name = itemName({ ...item, jewel: null });
  item.jewel = stone.template;
  p.hp = Math.min(p.hp, stats(p).maxHp);
  tally(p, "gemsSet");
  return { message: `Set a ${gem.name.toLowerCase()} in ${name}: ${gem.text}.` };
}
