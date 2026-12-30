// The vault (HW-211): every merchant's counter opens the same strongroom. Forty slots for gear and
// stacks, and up to 500 of each herb, ore and fish. Saved with the character.
import { ITEMS, describeItem, itemName } from "./content.js";
import { slotsUsed, surplus } from "./commerce.js";
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";

export const VAULT = { slots: 40, pouch: 500 };
const open = (p) => (p.vault ??= { items: [], pouch: {} });
const used = (v) => slotsUsed({ inventory: v.items });

export function vaultAct(world, p, a, fail) {
  fail(!world.mail.nearMailbox(p), "Find a merchant: every one keeps a key to the vault.");
  // Empty the pouch in one go, as far as it fits (HW-237).
  if (a.op === "store-all") {
    const v = open(p);
    let n = 0;
    for (const kind of Object.keys(REAGENTS)) {
      const m = Math.min(surplus(p, kind), VAULT.pouch - (v.pouch[kind] ?? 0));
      if (m < 1) continue;
      p.materials[kind] -= m;
      v.pouch[kind] = (v.pouch[kind] ?? 0) + m;
      n += m;
    }
    fail(!n, "You have no herbs, ore or fish to store, or no room for more.");
    return { message: `Stored ${n} herbs, ore and fish.` };
  }
  fail(!["store", "take"].includes(a.op), "Choose store or take.");
  const storing = a.op === "store",
    v = open(p),
    kind = typeof a.item === "string" && a.item.startsWith("reagent-") ? a.item.slice(8) : null;
  if (kind) {
    fail(!Object.hasOwn(REAGENTS, kind), "Choose something from your pouch.");
    const { name } = REAGENTS[kind],
      held = v.pouch[kind] ?? 0,
      // As many as there are, as far as they fit.
      most = storing ? Math.min(surplus(p, kind), VAULT.pouch - held) : Math.min(held, POUCH_LIMIT - (p.materials[kind] ?? 0)),
      n = a.quantity ?? most;
    fail(most < 1, storing ? (held >= VAULT.pouch ? `Your vault can’t hold more ${name}.` : `You have no ${name} to spare.`) : held ? `Your pouch can’t hold more ${name}.` : `There’s no ${name} in your vault.`);
    fail(!Number.isInteger(n) || n < 1 || n > most, `Choose 1 to ${most}.`);
    p.materials[kind] += storing ? -n : n;
    v.pouch[kind] = held + (storing ? n : -n);
    if (!v.pouch[kind]) delete v.pouch[kind];
    return { message: `${storing ? "Stored" : "Took out"} ${name} ×${n}.` };
  }
  const from = storing ? p.inventory : v.items,
    item = from.find((i) => i.id === a.item);
  fail(!item, storing ? "Choose an item from your bags." : "That isn’t in your vault.");
  fail(storing && Object.values(p.equipment).includes(item.id), "Take that off before you store it.");
  // Draughts, food and maps move as a whole stack.
  const moving = ITEMS[item.template].slot === "consumable" ? from.filter((i) => i.template === item.template) : [item],
    gone = new Set(moving);
  if (storing) fail(slotsUsed({ inventory: [...v.items, ...moving] }) > VAULT.slots, "Your vault is full.");
  else fail(slotsUsed({ inventory: [...p.inventory, ...moving] }) > 60, "Your bag is full.");
  if (storing) {
    p.inventory = p.inventory.filter((i) => !gone.has(i));
    v.items.push(...moving);
  } else {
    v.items = v.items.filter((i) => !gone.has(i));
    p.inventory.push(...moving);
  }
  return { message: `${storing ? "Stored" : "Took out"} ${itemName(item)}${moving.length > 1 ? ` ×${moving.length}` : ""}.` };
}
// Things on a shelf, with stacks counted rather than listed.
export function shelves(list) {
  const stacks = new Map(),
    items = [];
  for (const i of list) {
    const stack = ITEMS[i.template]?.slot === "consumable" && stacks.get(i.template);
    if (stack) stack.count++;
    else {
      const d = { ...describeItem(i), count: 1 };
      stacks.set(i.template, d);
      items.push(d);
    }
  }
  return items;
}
// What the vault holds, sent only at a counter.
export function vaultView(world, p) {
  if (!world.mail.nearMailbox(p)) return null;
  const v = p.vault ?? { items: [], pouch: {} };
  return { slots: VAULT.slots, used: used(v), limit: VAULT.pouch, items: shelves(v.items), pouch: { ...v.pouch } };
}
