// Tempering (HW-212): a smith can work a piece of gear up to +3. Each step adds 4% to what the piece
// gives, and costs ore of its level and gold. The temper stays with the piece, whoever owns it.
import { ITEMS, itemName, stats } from "./content.js";
import { SMITH_TIERS } from "./content-world.js";
import { REAGENTS } from "../public/reagents.js";
import { count as tally } from "./achievements.js";

export const MAX_TEMPER = 3;
// What the next step costs, or null when there isn't one.
export function temperCost(item) {
  const def = ITEMS[item?.template],
    step = (item?.temper ?? 0) + 1;
  if (!def || def.slot === "consumable" || step > MAX_TEMPER) return null;
  const tier = SMITH_TIERS.filter((t) => t.level <= def.level).at(-1) ?? SMITH_TIERS[0];
  return { step, ore: tier.ore, count: 3 * step, gold: 4 * Math.max(3, def.level) * step, skill: tier.skill };
}
export function temper(world, p, a, fail) {
  const item = p.inventory.find((i) => i.id === a.item);
  fail(!item, "That item is not in your bag.");
  fail(ITEMS[item.template]?.slot === "consumable", "Only gear can be tempered.");
  const c = temperCost(item);
  fail(!c, `${itemName(item)} can’t be tempered any further.`);
  const have = p.professions.blacksmithing;
  fail(!have, "Learn Blacksmithing from Smith Bran at camp first.");
  fail(have < c.skill, `Requires Blacksmithing ${c.skill}.`);
  fail(p.materials[c.ore] < c.count, `You need ${c.count} ${REAGENTS[c.ore].name}.`);
  fail(p.coins < c.gold, `Tempering this costs ${c.gold} gold.`);
  p.materials[c.ore] -= c.count;
  p.coins -= c.gold;
  item.temper = c.step;
  p.professions.blacksmithing = Math.max(have, Math.min(world.professionCap, have + 1));
  tally(p, "tempered");
  if (c.step === MAX_TEMPER) tally(p, "temperedFull");
  p.hp = Math.min(p.hp, stats(p).maxHp);
  return { message: `Tempered: ${itemName(item)} · Blacksmithing ${p.professions.blacksmithing}/100.` };
}
