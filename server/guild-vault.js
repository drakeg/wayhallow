// The guild vault (HW-272): sixty slots, a pouch and a purse that a whole guild shares, opened at any
// merchant's counter. Everyone can put things in. Members take things out; officers can also take gold.
// The last thirty comings and goings are written down for all to see.
import { ITEMS, itemName } from "./content.js";
import { slotsUsed, surplus } from "./commerce.js";
import { shelves } from "./vault.js";
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
import { count as tally } from "./achievements.js";

export const GUILD_VAULT = { slots: 60, pouch: 999, log: 30, gold: 1000000 };
const MEMBER = 2,
  OFFICER = 1;
export const loadVault = (v) => ({ items: v?.items ?? [], pouch: v?.pouch ?? {}, gold: v?.gold ?? 0, log: v?.log ?? [] });
const open = (g) => (g.vault ??= loadVault());
export const vaultHolds = (g) => !!g?.vault && (g.vault.items.length > 0 || g.vault.gold > 0 || Object.keys(g.vault.pouch).length > 0);

export function guildVaultAct(world, p, a, now, fail) {
  const g = world.guilds.of(p);
  fail(!g, "You aren’t in a guild.");
  fail(!world.mail.nearMailbox(p), "Find a merchant: every one keeps a key to your guild’s vault.");
  fail(!["store", "take"].includes(a.op), "Choose store or take.");
  const storing = a.op === "store",
    rank = world.guilds.rank(p),
    v = open(g),
    done = (what) => {
      v.log.push({ name: p.name, storing, what, at: now });
      if (v.log.length > GUILD_VAULT.log) v.log = v.log.slice(-GUILD_VAULT.log);
      if (storing) tally(p, "guildStored");
      return { message: storing ? `Put ${what} in the guild vault.` : `Took ${what} from the guild vault.` };
    };
  if (a.item === "gold") {
    const n = a.quantity;
    fail(!Number.isInteger(n) || n < 1, "Choose a whole number of gold.");
    fail(!storing && rank > OFFICER, "Only officers and the Guild Master can take gold.");
    fail(storing ? n > p.coins : n > v.gold, storing ? "You don’t have that much gold." : "The guild doesn’t have that much gold.");
    fail(storing && v.gold + n > GUILD_VAULT.gold, "The guild’s purse can’t hold that much.");
    p.coins += storing ? -n : n;
    v.gold += storing ? n : -n;
    return done(`${n} gold`);
  }
  fail(!storing && rank > MEMBER, "Initiates can put things in, but not take them out. An officer can promote you.");
  const kind = typeof a.item === "string" && a.item.startsWith("reagent-") ? a.item.slice(8) : null;
  if (kind) {
    fail(!Object.hasOwn(REAGENTS, kind), "Choose something from the pouch.");
    const { name } = REAGENTS[kind],
      held = v.pouch[kind] ?? 0,
      most = storing ? Math.min(surplus(p, kind), GUILD_VAULT.pouch - held) : Math.min(held, POUCH_LIMIT - (p.materials[kind] ?? 0)),
      n = a.quantity ?? most;
    fail(most < 1, storing ? (surplus(p, kind) < 1 ? `You have no ${name} to spare.` : `The guild vault can’t hold more ${name}.`) : held ? `Your pouch can’t hold more ${name}.` : `There’s no ${name} in the guild vault.`);
    fail(!Number.isInteger(n) || n < 1 || n > most, `Choose 1 to ${most}.`);
    p.materials[kind] += storing ? -n : n;
    v.pouch[kind] = held + (storing ? n : -n);
    if (!v.pouch[kind]) delete v.pouch[kind];
    return done(`${name} ×${n}`);
  }
  const from = storing ? p.inventory : v.items,
    item = from.find((i) => i.id === a.item);
  fail(!item, storing ? "Choose an item from your bags." : "Somebody has taken that already.");
  if (storing) {
    fail(Object.values(p.equipment).includes(item.id), "Take that off before you store it.");
    fail(item.keep, "You’ve marked that to keep. Unmark it in your bags first.");
    // The same rule as mail and trade.
    fail(ITEMS[item.template]?.dungeon, "Treasure from a dungeon, raid or world boss stays with whoever won it.");
  }
  // Supplies move twenty at a time, so nobody empties the shelf by accident.
  const moving = ITEMS[item.template].slot === "consumable" ? [item, ...from.filter((i) => i !== item && i.template === item.template)].slice(0, 20) : [item],
    gone = new Set(moving);
  if (storing) fail(slotsUsed({ inventory: [...v.items, ...moving] }) > GUILD_VAULT.slots, "The guild vault is full.");
  else fail(slotsUsed({ inventory: [...p.inventory, ...moving] }) > 60, "Your bag is full.");
  if (storing) {
    p.inventory = p.inventory.filter((i) => !gone.has(i));
    v.items.push(...moving);
  } else {
    v.items = v.items.filter((i) => !gone.has(i));
    p.inventory.push(...moving);
  }
  return done(`${itemName(item)}${moving.length > 1 ? ` ×${moving.length}` : ""}`);
}
// Sent only at a counter, and only to the guild.
export function guildVaultView(world, p) {
  const g = world.guilds.of(p);
  if (!g || !world.mail.nearMailbox(p)) return null;
  const v = g.vault ?? loadVault(),
    rank = world.guilds.rank(p);
  return { name: g.name, slots: GUILD_VAULT.slots, used: slotsUsed({ inventory: v.items }), limit: GUILD_VAULT.pouch, gold: v.gold, items: shelves(v.items), pouch: { ...v.pouch }, log: v.log.slice(-10).reverse(), canTake: rank <= MEMBER, canTakeGold: rank <= OFFICER };
}
