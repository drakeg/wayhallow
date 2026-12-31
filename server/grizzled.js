// Grizzled creatures (HW-281): now and then something that has been beaten comes back having learned
// from it. It's tougher, hits harder, and is worth a good deal more.
import { GRIZZLED } from "../public/grizzled.js";

// `on` makes it so (or not) without rolling, for creatures read back from a save.
export function grizzle(world, e, on = null) {
  // Only the wider world's own creatures: not the named, the starter clearing's, or anything summoned.
  if (!String(e.id).startsWith("wild-")) return e;
  // Whatever it was last time, it starts again as one of its kind.
  delete e.grizzled;
  delete e.damageScale;
  if (!(on ?? ((e.level ?? 1) >= GRIZZLED.from && world.grizzledRandom() < GRIZZLED.chance))) return e;
  e.grizzled = true;
  e.name = `Grizzled ${e.name}`;
  e.maxHp = Math.round(e.maxHp * GRIZZLED.hp);
  e.damageScale = GRIZZLED.damage;
  return e;
}
