// Outfits (HW-226): save what you're wearing under a name, and put it all back on in one go.
import { ITEMS, itemName, stats, noteSet } from "./content.js";

export const OUTFITS = { most: 5, name: 20 };
const SLOTS = ["weapon", "chest", "charm"];
export function outfitAct(p, a, fail) {
  p.outfits ??= [];
  const name = typeof a.name === "string" ? a.name.trim() : "",
    at = p.outfits.findIndex((o) => o.name.toLowerCase() === name.toLowerCase());
  fail(!name || name.length > OUTFITS.name || /[\x00-\x1f\x7f]/.test(name), `Name the outfit, in up to ${OUTFITS.name} characters.`);
  if (a.op === "save") {
    const worn = Object.fromEntries(SLOTS.filter((s) => p.inventory.some((i) => i.id === p.equipment[s])).map((s) => [s, p.equipment[s]]));
    fail(!Object.keys(worn).length, "Put something on first.");
    fail(at < 0 && p.outfits.length >= OUTFITS.most, `You can keep ${OUTFITS.most} outfits. Forget one first.`);
    if (at < 0) p.outfits.push({ name, worn });
    else p.outfits[at] = { name, worn };
    return { message: `Saved what you’re wearing as “${name}”.` };
  }
  fail(at < 0, `You have no outfit called “${name}”.`);
  const outfit = p.outfits[at];
  if (a.op === "forget") {
    p.outfits.splice(at, 1);
    return { message: `Forgot “${outfit.name}”.` };
  }
  fail(a.op !== "wear", "Choose save, wear or forget.");
  const missing = [];
  let on = 0;
  for (const [slot, id] of Object.entries(outfit.worn)) {
    const item = p.inventory.find((i) => i.id === id);
    if (!item) missing.push(slot);
    else {
      p.equipment[ITEMS[item.template].slot] = item.id;
      on++;
    }
  }
  fail(!on, `None of “${outfit.name}” is in your bags.`);
  p.hp = Math.min(p.hp, stats(p).maxHp);
  noteSet(p);
  return { message: `You put on “${outfit.name}”.${missing.length ? ` Not in your bags: ${missing.join(", ")}.` : ""}` };
}
export const outfitsView = (p) =>
  (p.outfits ?? []).map((o) => ({
    name: o.name,
    pieces: Object.values(o.worn).map((id) => p.inventory.find((i) => i.id === id)).filter(Boolean).map(itemName),
    missing: Object.values(o.worn).filter((id) => !p.inventory.some((i) => i.id === id)).length,
    worn: Object.entries(o.worn).every(([s, id]) => p.equipment[s] === id),
  }));
