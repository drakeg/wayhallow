// Bonds with companions (HW-282). Every minute you spend walking or riding out in the open with a
// companion brings it a little closer. Once it's easy with you, it brings you things it finds.
import { COMPANION } from "../public/companions.js";
import { BONDS, bondRank } from "../public/bonds.js";
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
import { ZONES, inSanctuary, zoneAt } from "../public/world-config.js";
import { gemFor } from "./gems.js";
import { itemName, questDay } from "./content.js";
import { slotsUsed } from "./commerce.js";
import { count as tally } from "./achievements.js";

export const BOND = { minute: 60000, walk: 10, chance: 1 / 10, gem: 0.12 };
const herbOf = (zone) => Object.keys(REAGENTS).find((k) => REAGENTS[k].zone === zone);

// Once a second for everyone online.
export function mindCompanion(world, p, now) {
  const c = COMPANION[p.companion];
  if (!c || p.dead || p.instance || p.travel) return void (p.stroll = null);
  const s = p.stroll;
  if (!s || s.id !== c.id) return void (p.stroll = { id: c.id, at: now, x: p.x, z: p.z });
  if (now - s.at < BOND.minute) return;
  const walked = Math.hypot(p.x - s.x, p.z - s.z) >= BOND.walk;
  p.stroll = { id: c.id, at: now, x: p.x, z: p.z };
  // Standing about doesn't count, and nor does a town.
  if (!walked || inSanctuary(p)) return;
  p.bonds ??= {};
  const before = bondRank(p.bonds[c.id]);
  p.bonds[c.id] = (p.bonds[c.id] ?? 0) + 1;
  const rank = bondRank(p.bonds[c.id]);
  if (rank > before) {
    world.system(p, `Your ${c.name.toLowerCase()} is ${BONDS[rank].name.toLowerCase()} with you now. It’ll bring you up to ${BONDS[rank].finds} thing${BONDS[rank].finds > 1 ? "s" : ""} a day that it finds.`, now);
    if (rank === BONDS.length - 1) tally(p, "devoted");
  }
  fetch(world, p, c, rank, now);
}
function fetch(world, p, c, rank, now) {
  const n = p.finds?.day === questDay(now) ? p.finds.n : 0;
  if (n >= BONDS[rank].finds || (p.combatUntil ?? 0) > now || world.petRandom() >= BOND.chance) return;
  const zone = zoneAt(p.x, p.z),
    kind = herbOf(zone);
  let found;
  // Only the devoted turn up anything that shines.
  if (rank === BONDS.length - 1 && world.petRandom() < BOND.gem) {
    const gem = gemFor(world, ZONES[zone].levels[1]);
    if (slotsUsed({ inventory: [...p.inventory, gem] }) > 60) return;
    p.inventory.push(gem);
    found = `a ${itemName(gem).toLowerCase()}`;
  } else {
    const some = Math.min(1 + rank, POUCH_LIMIT - (p.materials[kind] ?? 0));
    if (some < 1) return;
    p.materials[kind] += some;
    found = `${REAGENTS[kind].name} ×${some}`;
  }
  p.finds = { day: questDay(now), n: n + 1 };
  tally(p, "petFinds");
  world.system(p, `Your ${c.name.toLowerCase()} drops something at your feet: ${found}.`, now);
}
