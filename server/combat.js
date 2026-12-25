// Combat tuning shared by the world simulation. All numbers are original to Wayhallow.
import { levelAt, subzoneAt, zoneAt } from "../public/world-config.js";
import { BEASTS, UNDEAD, ZONE_CREATURES } from "../public/creatures.js";
export { ZONE_CREATURES };

export const MELEE_RANGE = 3.2;
export const LEASH_RANGE = 32;
export const COMBAT_LINGER = 5000;
export const CRIT_CHANCE = 0.06;
export const CRIT_MULTIPLIER = 2;
export const MOB_SWING = 2000;
export const MOB_REACH = 2.2;

export function mobStats(level) {
  return {
    maxHp: 60 + (level - 1) * 28,
    damage: 6 + level * 2,
    chaseSpeed: 4.1,
  };
}
const HAUNTED = ["Amberwatch Ruins", "Moonwell Grove"];
// Level, health and creature type follow where a creature (re)spawns.
export function applyLevel(e) {
  // Named creatures keep their own level, health and name wherever they stand (HW-190).
  if (e.named) return e;
  e.level = levelAt(e.x, e.z);
  e.maxHp = mobStats(e.level).maxHp;
  const parts = String(e.id ?? "").split("-"),
    slot = Number(parts.at(-1)) || 0;
  if (parts[0] === "wild") {
    const table = ZONE_CREATURES[zoneAt(e.x, e.z)],
      type = table[slot % table.length];
    e.kind = type.kind;
    e.name = type.name;
    e.zoneId = zoneAt(e.x, e.z);
    return e;
  }
  const undead = e.level >= 3 || HAUNTED.includes(subzoneAt(e.x, e.z)),
    type = undead ? UNDEAD[slot % UNDEAD.length] : BEASTS[slot % BEASTS.length];
  e.kind = type.kind;
  e.name = type.name;
  // The starter creatures live in the Stillwood too, so they stir with it (HW-239).
  e.zoneId = "stillwood";
  return e;
}
// Aggro radius grows when a creature outlevels you and shrinks when you outlevel it.
export function aggroRadius(mobLevel, playerLevel) {
  return Math.max(2.5, Math.min(12, 7 + (mobLevel - playerLevel) * 1.2));
}
// Experience scales with the level gap; creatures five or more levels below give none.
export function killExperience(mobLevel, playerLevel) {
  if (playerLevel - mobLevel >= 5) return 0;
  const scale = Math.max(0.2, Math.min(1.5, 1 + (mobLevel - playerLevel) * 0.15));
  return Math.round(35 * scale);
}
export function autoAttackDamage(stats, swing) {
  return Math.max(1, Math.round(stats.damage * 0.4 * (swing / 2000)));
}
