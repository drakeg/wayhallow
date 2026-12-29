import { count as tally } from "./achievements.js";
import { ITEMS, itemName, stats } from "./content.js";
import { PHILTRE_PRICES, PHILTRE_RECIPES, PHILTRE_TIME, bonusText } from "./philtres.js";
import { randomUUID } from "node:crypto";
import { GEAR_PRICES, SMITH_RECIPES } from "./content-world.js";
import { WHISTLE_PRICES } from "./companions.js";
import { GEMS } from "../public/gems.js";
import { placeOf, priceFor } from "../public/standing.js";
import { COOK_RECIPES, MEAL_PRICES, WELL_FED } from "./cooking.js";
export { SMITH_RECIPES };
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
export const PRICES = {
  // Zone gear: sold to merchants, never stocked (buy price null).
  ...GEAR_PRICES,
  "warden-blade": [24, 6],
  "grove-coat": [30, 8],
  "amber-charm": [20, 5],
  thornblade: [80, 20],
  "ironbark-mail": [90, 22],
  moonstone: [65, 16],
  "healing-draught": [8, 2],
  "travelers-bread": [3, 1],
  "spring-water": [3, 1],
  "greater-draught": [18, 5],
  "amber-tonic": [null, 8],
  "mire-salve": [null, 10],
  "frostbloom-elixir": [null, 12],
  "stoneheart-draught": [null, 14],
  "ember-draught": [null, 16],
  "gloamcap-brew": [null, 18],
  "sunpetal-cordial": [null, 20],
  "starlight-elixir": [null, 24],
  "gravelace-draught": [null, 45],
  "shardbloom-draught": [null, 50],
  "treasure-map": [null, 20],
  ...MEAL_PRICES,
  ...PHILTRE_PRICES,
  ...WHISTLE_PRICES,
  ...Object.fromEntries(Object.values(GEMS).map((g) => [g.id, [null, g.sell]])),
};
export const RECIPES = {
  "healing-draught": { name: "Starleaf healing draught", herbs: { starleaf: 2 }, skill: 1, heal: 60 },
  "greater-draught": { name: "Greater Starleaf draught", herbs: { starleaf: 4 }, skill: 5, heal: 110 },
  "amber-tonic": { name: "Amberroot tonic", herbs: { amberroot: 2, starleaf: 1 }, skill: 12, heal: 150 },
  "mire-salve": { name: "Bog myrtle salve", herbs: { bogmyrtle: 3 }, skill: 20, heal: 190 },
  "frostbloom-elixir": { name: "Frostbloom elixir", herbs: { frostbloom: 2, bogmyrtle: 1 }, skill: 30, heal: 230 },
  "stoneheart-draught": { name: "Stoneheart draught", herbs: { stonemoss: 3 }, skill: 40, heal: 280 },
  "ember-draught": { name: "Emberthorn draught", herbs: { emberthorn: 2, stonemoss: 1 }, skill: 50, heal: 320 },
  "gloamcap-brew": { name: "Gloamcap brew", herbs: { gloamcap: 3 }, skill: 60, heal: 370 },
  "sunpetal-cordial": { name: "Sunpetal cordial", herbs: { sunpetal: 2, gloamcap: 1 }, skill: 70, heal: 420 },
  "starlight-elixir": { name: "Starlight elixir", herbs: { starlily: 2, sunpetal: 1 }, skill: 80, heal: 480 },
  "gravelace-draught": { name: "Gravelace draught", herbs: { gravelace: 3, starlily: 1 }, skill: 86, heal: 540 },
  "shardbloom-draught": { name: "Shardbloom draught", herbs: { shardbloom: 2, gravelace: 2 }, skill: 92, heal: 600 },
  ...PHILTRE_RECIPES,
};
// Who teaches each profession, all of them at camp.
const MIRA = { trainer: true, who: "Mira teaches Herbalism and Alchemy." },
  BRAN = { trainer: "smith", who: "Smith Bran at camp teaches Mining and Blacksmithing." },
  JOSSE = { trainer: "angler", who: "Angler Josse at camp teaches Fishing and Cooking." },
  TEACHERS = { herbalism: MIRA, alchemy: MIRA, mining: BRAN, blacksmithing: BRAN, fishing: JOSSE, cooking: JOSSE };
const requireThat = (ok, message) => {
  if (!ok) throw Object.assign(new Error(message), { status: 400 });
};
const BUYBACK = 10;
// Uncommon weapons, armour and charms in the bags that aren't being worn (HW-195).
export const spareGear = (p) =>
  p.inventory.filter((i) => {
    const def = ITEMS[i.template];
    return def?.rarity === "Uncommon" && def.slot !== "consumable" && !i.keep && !i.temper && !i.jewel && Object.hasOwn(PRICES, i.template) && !Object.values(p.equipment).includes(i.id);
  });
// Herbs free to sell or brew: four Starleaf stay reserved while the gathering quest is active.
export function surplus(p, kind = "starleaf") {
  return Math.max(
    0,
    (p.materials[kind] ?? 0) -
      (kind === "starleaf" && ["active", "ready"].includes(p.quests.starleaf.status) ? 4 : 0),
  );
}
// Everything that's made from the pouch: draughts, forged gear and meals. Several can be made in one
// go (HW-203): all of them or none, so nothing is spent on a batch that wouldn't fit.
export const CRAFT_BATCH = 20;
const CRAFTS = [
  { id: "blacksmithing", name: "Blacksmithing", recipes: SMITH_RECIPES, needs: "ores", verb: "Forged", learn: "Learn Blacksmithing from Smith Bran at camp first." },
  { id: "cooking", name: "Cooking", recipes: COOK_RECIPES, needs: "fish", verb: "Cooked", learn: "Learn Cooking from Angler Josse at camp first." },
  { id: "alchemy", name: "Alchemy", recipes: RECIPES, needs: "herbs", verb: "Crafted", learn: "Learn Alchemy from Herbalist Mira first." },
];
function craft(p, a, professionCap) {
  const known = typeof a.recipe === "string",
    c = CRAFTS.find((c) => known && Object.hasOwn(c.recipes, a.recipe)) ?? CRAFTS.at(-1),
    quantity = a.quantity ?? 1;
  requireThat(p.professions[c.id] > 0, c.learn);
  const recipe = known && Object.hasOwn(c.recipes, a.recipe) ? c.recipes[a.recipe] : null;
  requireThat(recipe, "Choose an Alchemy recipe.");
  requireThat(Number.isInteger(quantity) && quantity >= 1 && quantity <= CRAFT_BATCH, `Make 1 to ${CRAFT_BATCH} at a time.`);
  requireThat(p.professions[c.id] >= recipe.skill, `Requires ${c.name} ${recipe.skill}.`);
  const needs = Object.entries(recipe[c.needs]);
  for (const [kind, n] of needs)
    requireThat(
      surplus(p, kind) >= n * quantity,
      kind === "starleaf" ? "Not enough surplus Starleaf. Keep four for your active quest." : `You need ${n * quantity} ${REAGENTS[kind].name}.`,
    );
  requireThat(slotsUsed(p, a.recipe, quantity) <= 60, "Your bag is full.");
  for (const [kind, n] of needs) p.materials[kind] -= n * quantity;
  for (let i = 0; i < quantity; i++) {
    p.inventory.push({ id: randomUUID(), template: a.recipe });
    const skill = p.professions[c.id],
      // Harder forging teaches more.
      gain = c.id === "blacksmithing" && recipe.skill + 10 >= skill ? 3 : 1;
    p.professions[c.id] = Math.max(skill, Math.min(professionCap, skill + gain));
  }
  tally(p, "crafted", quantity);
  if (c.id === "cooking") tally(p, "cooked", quantity);
  return { message: `${c.verb} ${recipe.name}${quantity > 1 ? ` ×${quantity}` : ""} · ${c.name} ${p.professions[c.id]}/100.` };
}
export function commerce(p, a, npcs, now, professionCap = 100) {
  if (!["buy", "sell", "buyback", "learn", "craft", "consume"].includes(a.type))
    return null;
  if (["buy", "sell", "buyback", "learn"].includes(a.type)) {
    const npc = npcs.find((n) => n.id === a.vendor);
    requireThat(npc?.merchant, "Choose a merchant.");
    requireThat(
      Math.hypot(p.x - npc.x, p.z - npc.z) <= 4.5,
      "Move closer to the merchant.",
    );
    requireThat(p.talkedNpc === npc.id, "Talk to the merchant first.");
  }
  if (a.type === "buy") {
    if (a.template === "starleaf") {
      const quantity = a.quantity ?? 1;
      requireThat(
        Number.isInteger(quantity) && quantity >= 1 && quantity <= 99,
        "Choose a quantity from 1 to 99.",
      );
      requireThat(p.coins >= quantity * 2, "Not enough gold.");
      requireThat(
        p.materials.starleaf + quantity <= 99,
        "Your herb pouch is full.",
      );
      p.coins -= quantity * 2;
      p.materials.starleaf += quantity;
      return { message: `Bought Starleaf ×${quantity}.` };
    }
    requireThat(
      typeof a.template === "string" && Object.hasOwn(PRICES, a.template),
      "That item is not for sale.",
    );
    requireThat(PRICES[a.template][0] !== null, "That item is not for sale.");
    // Supplies come by the armful, up to a full stack (HW-217); gear one piece at a time.
    const quantity = a.quantity ?? 1,
      most = ITEMS[a.template].slot === "consumable" ? 20 : 1;
    requireThat(Number.isInteger(quantity) && quantity >= 1 && quantity <= most, most > 1 ? "Buy 1 to 20 at a time." : "Buy gear one piece at a time.");
    requireThat(slotsUsed(p, a.template, quantity) <= 60, "Your bag is full.");
    // A town that knows you takes something off (HW-260).
    const price = priceFor(PRICES[a.template][0], p, placeOf(npcs.find((n) => n.id === a.vendor))) * quantity;
    requireThat(p.coins >= price, "Not enough gold.");
    p.coins -= price;
    for (let i = 0; i < quantity; i++) p.inventory.push({ id: randomUUID(), template: a.template });
    return { message: `Bought ${ITEMS[a.template].name}${quantity > 1 ? ` ×${quantity}` : ""} for ${price} gold.` };
  }
  // Sell every spare piece of Uncommon gear at once (HW-195). All of it can be bought back.
  if (a.type === "sell" && a.spare) {
    const spare = spareGear(p);
    requireThat(spare.length, "You have no spare Uncommon gear to sell.");
    const sold = spare.map((i) => ({ ...i, price: PRICES[i.template][1] })),
      total = sold.reduce((n, i) => n + i.price, 0),
      gone = new Set(sold.map((i) => i.id));
    p.inventory = p.inventory.filter((i) => !gone.has(i.id));
    p.coins += total;
    p.buyback = [...sold, ...p.buyback].slice(0, Math.max(BUYBACK, sold.length));
    return { message: `Sold ${sold.length} Uncommon ${sold.length === 1 ? "item" : "items"} for ${total} gold.` };
  }
  if (a.type === "sell") {
    const kind = typeof a.item === "string" && a.item.startsWith("reagent-") ? a.item.slice(8) : null;
    if (kind) {
      requireThat(Object.hasOwn(REAGENTS, kind), "Choose a herb from your pouch.");
      const quantity = a.quantity ?? 1,
        herb = REAGENTS[kind];
      requireThat(
        Number.isInteger(quantity) && quantity > 0 && quantity <= POUCH_LIMIT,
        "Choose a quantity from 1 to 99.",
      );
      requireThat(
        surplus(p, kind) >= quantity,
        kind === "starleaf" ? "Keep four Starleaf for your active quest; gather extra or turn it in first." : `You don’t have that much ${herb.name}.`,
      );
      p.materials[kind] -= quantity;
      p.coins += quantity * herb.value;
      return { message: `Sold ${herb.name} ×${quantity} for ${quantity * herb.value} gold.` };
    }
    const item = p.inventory.find((i) => i.id === a.item);
    requireThat(
      item && Object.hasOwn(PRICES, item.template),
      "Choose an item from your bags.",
    );
    requireThat(
      !Object.values(p.equipment).includes(item.id),
      "Replace this equipped item before selling it.",
    );
    requireThat(!item.keep, "You’ve marked that to keep. Unmark it in your bags first.");
    // Supplies can go a whole stack at a time (HW-229); gear one piece at a time.
    const quantity = a.quantity ?? 1,
      alike = ITEMS[item.template].slot === "consumable" ? [item, ...p.inventory.filter((i) => i !== item && i.template === item.template)] : [item];
    requireThat(Number.isInteger(quantity) && quantity >= 1 && quantity <= alike.length, `Sell 1 to ${alike.length}.`);
    const price = PRICES[item.template][1],
      sold = alike.slice(0, quantity),
      gone = new Set(sold);
    p.inventory = p.inventory.filter((i) => !gone.has(i));
    p.coins += price * quantity;
    p.buyback = [...sold.map((i) => ({ ...i, price })), ...p.buyback].slice(0, Math.max(BUYBACK, quantity));
    return { message: `Sold ${itemName(item)}${quantity > 1 ? ` ×${quantity}` : ""} for ${price * quantity} gold.` };
  }
  if (a.type === "buyback") {
    const item = p.buyback.find((i) => i.id === a.item);
    requireThat(item, "That item is no longer in buyback.");
    // Counting the item itself: a full bag used to stretch to 61 slots (HW-219).
    requireThat(slotsUsed(p, item.template) <= 60, "Your bag is full.");
    requireThat(p.coins >= item.price, "Not enough gold.");
    p.coins -= item.price;
    const { price, ...back } = item;
    p.inventory.push(back);
    p.buyback = p.buyback.filter((i) => i.id !== item.id);
    return { message: `Bought back ${itemName(item)}.` };
  }
  if (a.type === "learn") {
    const teacher = Object.hasOwn(TEACHERS, a.profession ?? "") ? TEACHERS[a.profession] : null;
    requireThat(teacher, "Choose a profession.");
    requireThat(npcs.find((n) => n.id === a.vendor)?.trainer === teacher.trainer, teacher.who);
    requireThat(!p.professions[a.profession], "You already know that profession.");
    p.professions[a.profession] = 1;
    return {
      message: `Learned ${a.profession[0].toUpperCase() + a.profession.slice(1)} — skill 1/100.`,
    };
  }
  if (a.type === "craft") return craft(p, a, professionCap);
  const item = p.inventory.find((i) => i.id === a.item),
    def = ITEMS[item?.template];
  requireThat(!def?.gem, "Pick a piece of gear in your bags to set that in.");
  if (def?.food || def?.drink) {
    requireThat(!((p.combatUntil ?? 0) > now), "You can’t eat or drink while in combat.");
    requireThat(
      !def.drink || p.classId !== "warrior",
      "Warriors don’t use mana. Try bread instead.",
    );
    requireThat(!def.meal || p.level >= def.level, `Requires level ${def.level}.`);
    p.inventory = p.inventory.filter((i) => i.id !== item.id);
    // Sitting restores the amount over 18 seconds; moving, attacking or being hit ends it.
    p.eating = {
      until: now + 18000,
      hp: (def.food ?? 0) / 18,
      power: (def.drink ?? 0) / 18,
      kind: def.food ? "food" : "drink",
      // A cooked meal leaves you well fed once you've sat over it for a while (HW-201).
      ...(def.meal && { meal: item.template, fedAt: now + WELL_FED.delay }),
    };
    p.input = { x: 0, z: 0 };
    p.casting = null;
    return { message: def.food ? `You sit down to eat ${def.name}.` : `You sit down to drink ${def.name}.` };
  }
  // Philtres work for half an hour; a new one replaces the last (HW-213).
  if (def?.philtre) {
    requireThat(!((p.combatUntil ?? 0) > now), "You can’t drink a philtre while in combat.");
    requireThat(p.level >= def.level, `Requires level ${def.level}.`);
    p.inventory = p.inventory.filter((i) => i.id !== item.id);
    p.philtre = { template: item.template, until: now + PHILTRE_TIME };
    p.hp = Math.min(p.hp, stats(p).maxHp);
    return { message: `You drink the ${def.name}: ${bonusText(def.philtre)} for ${PHILTRE_TIME / 60000} minutes.` };
  }
  const heal = RECIPES[item?.template]?.heal;
  requireThat(heal, "Choose a healing draught from your bags.");
  requireThat(now >= p.potionReadyAt, "Your potion is on cooldown.");
  requireThat(p.hp < stats(p).maxHp, "Your health is already full.");
  p.hp = Math.min(stats(p).maxHp, p.hp + heal);
  p.potionReadyAt = now + 20000;
  p.inventory = p.inventory.filter((i) => i.id !== item.id);
  return {
    message: `Used ${ITEMS[item.template].name} · restored up to ${heal} health.`,
  };
}

// Consumables stack 20 per bag slot; gear takes one slot each. Adding `template` is counted.
export function slotsUsed(p, template = null, quantity = 1) {
  const counts = {};
  let slots = 0;
  for (const i of [...p.inventory, ...(template ? Array(quantity).fill({ template }) : [])]) {
    if (ITEMS[i.template]?.slot === "consumable") counts[i.template] = (counts[i.template] ?? 0) + 1;
    else slots++;
  }
  for (const n of Object.values(counts)) slots += Math.ceil(n / 20);
  return slots;
}
