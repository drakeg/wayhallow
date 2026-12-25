// Runs the named creatures (HW-190). Each has a fixed lair, picked once from its zone's open
// ground, so players can learn where it lives. It comes back 20 to 40 minutes after it falls.
import { NAMED } from "../public/named.js";
import { ZONES, dryLand, zoneAt } from "../public/world-config.js";
import { mobStats } from "./combat.js";
import { nearTown } from "./wilderness.js";

export const NAMED_RULES = { hpScale: 4, damageScale: 1.35, xpScale: 4, trophyChance: 0.35, respawnMin: 20 * 60000, respawnMax: 40 * 60000 };
export const namedDelay = (random) => NAMED_RULES.respawnMin + Math.floor(random() * (NAMED_RULES.respawnMax - NAMED_RULES.respawnMin + 1));

// A small seeded generator: the same lairs in every world, without touching the world's own dice.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
// A spot of open ground in a zone, away from its town, roads and water. The same seed gives the same spot.
export function zoneSpot(zone, seed) {
  const r = seeded(seed),
    ring = ZONES[zone].ring,
    [near, far] = zone === "stillwood" ? [120, 120] : ring ? [1150, 1150] : [350, 420],
    clear = (x, z) => zoneAt(x, z) === zone && dryLand(x, z) && !nearTown(x, z);
  for (let i = 0; i < 20000; i++) {
    const a = r() * Math.PI * 2,
      d = near + r() * far,
      x = Math.round(Math.cos(a) * d),
      z = Math.round(Math.sin(a) * d);
    // Room to roam: the ground around the lair belongs to the same zone.
    if (clear(x, z) && [[25, 0], [-25, 0], [0, 25], [0, -25]].every(([dx, dz]) => zoneAt(x + dx, z + dz) === zone)) return { x, z };
  }
  throw Error(`No open ground in ${zone}.`);
}
export const LAIRS = Object.fromEntries(NAMED.map((n, i) => [n.id, zoneSpot(n.zone, 2700 + i * 97)]));

export function createNamed(saved = []) {
  return NAMED.map((n) => {
    const id = `named-${n.id}`,
      { x, z } = LAIRS[n.id],
      maxHp = mobStats(n.level).maxHp * NAMED_RULES.hpScale,
      old = saved.find((e) => e.id === id),
      down = old && !(old.hp > 0) && Number.isFinite(old.respawnAt);
    return {
      id, name: n.name, kind: n.kind, zoneId: n.zone, named: n.id, level: n.level,
      x, z, homeX: x, homeZ: z, anchorX: x, anchorZ: z,
      maxHp, hp: down ? 0 : maxHp, damageScale: NAMED_RULES.damageScale,
      respawnAt: down ? old.respawnAt : 0, lastAttack: 0,
      contributors: new Set(), threat: new Map(),
    };
  });
}
