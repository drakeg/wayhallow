// Wayside shrines (HW-222). Touch one for a blessing: 10% more experience and gold from creatures for
// half an hour. Each shrine answers you once a day, and finding one for the first time is worth
// some experience.
import { ZONES, zoneAt } from "../public/world-config.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { BLESSING, SHRINE_NAMES, SHRINE_REACH } from "../public/shrines.js";
import { LAIRS, zoneSpot } from "./named.js";
import { addExperience, questDay } from "./content.js";
import { count as tally } from "./achievements.js";

// The same places in every world, well away from the lair of the zone's named creature.
export const SHRINES = Object.entries(SHRINE_NAMES).map(([zone, name], i) => {
  for (let seed = 4100 + i * 97; ; seed++) {
    const at = zoneSpot(zone, seed);
    if (Math.hypot(at.x - LAIRS[zone].x, at.z - LAIRS[zone].z) > 70) return { id: `shrine-${zone}`, zone, name, ...at };
  }
});
const away = (p, s) => Math.hypot(s.x - p.x, s.z - p.z);
const open = (world) => SHRINES.filter((s) => !world.demo || world.demo.zones.includes(s.zone));
export const blessed = (p, now) => (p.blessing && p.blessing.until > now ? 1 + BLESSING.bonus : 1);

export function touchShrine(world, p, now, fail) {
  const s = p.instance ? null : open(world).find((s) => away(p, s) <= SHRINE_REACH);
  fail(!s, "There’s no shrine within reach.");
  fail(p.travel, "You’re riding with the caravan.");
  fail((p.combatUntil ?? 0) > now, "You can’t pray while in combat.");
  p.shrines ??= {};
  const first = !p.shrines[s.zone];
  fail(p.shrines[s.zone] === questDay(now), `The ${s.name} has answered you today. Come back tomorrow, or find another.`);
  world.dismount(p);
  world.breakRecall(p, now);
  p.shrines[s.zone] = questDay(now);
  p.blessing = { from: s.name, until: now + BLESSING.time };
  let found = "";
  if (first) {
    tally(p, "shrines");
    const xp = 25 + p.level * 15,
      capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap,
      gold = addExperience(p, xp, world.levelCap);
    found = capped ? (gold ? ` (+${gold} gold)` : "") : ` (+${xp} experience)`;
  }
  return { message: `The ${s.name} warms under your hand: ${BLESSING.bonus * 100}% more experience and gold from creatures for ${BLESSING.time / 60000} minutes.${found}` };
}
const COMPASS = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
export const heading = (p, s) => COMPASS[((Math.round(Math.atan2(s.z - p.z, s.x - p.x) / (Math.PI / 4)) % 8) + 8) % 8];
// /shrines: which you've found, which have answered today, and the way to one hidden in this zone.
export function listShrines(world, p, now) {
  const list = open(world),
    found = list.filter((s) => p.shrines?.[s.zone]);
  world.system(p, `Wayside shrines (${found.length} of ${list.length} found):`, now);
  for (const s of list) {
    const day = p.shrines?.[s.zone],
      here = !p.instance && zoneAt(p.x, p.z) === s.zone;
    world.system(p, day ? `✓ ${s.name} · ${ZONES[s.zone].name}${day === questDay(now) ? " · answered today" : ""}` : `– ${ZONES[s.zone].name}${here ? ` · somewhere to the ${heading(p, s)} of here` : ""}`, now);
  }
  return { shrines: list.map((s) => ({ zone: s.zone, found: !!p.shrines?.[s.zone] })) };
}
// What the client is told: shrines close enough to see, and those already found, for the map.
export const shrinesNear = (world, p, range) => (p.instance ? [] : open(world).filter((s) => away(p, s) < range));
export const shrinesFound = (p, now) => SHRINES.filter((s) => p.shrines?.[s.zone]).map((s) => ({ name: s.name, x: s.x, z: s.z, ready: p.shrines[s.zone] !== questDay(now) }));
