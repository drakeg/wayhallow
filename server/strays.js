// Strays (HW-240): where today's lost travellers are, and walking them home. They keep up with you on
// foot and no other way: ride, take the caravan, use your waystone, go underground or fall, and they
// turn back to wait where you found them.
import { ZONES, TOWNS, CAMP_CENTER, dryLand, inCamp, inSanctuary, zoneAt } from "../public/world-config.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { STRAYS, STRAY_REACH, strayOf } from "../public/strays.js";
import { dayNumber } from "../public/stirring.js";
import { seeded } from "./named.js";
import { heading } from "./shrines.js";
import { addExperience, questDay } from "./content.js";
import { count as tally } from "./achievements.js";
import { zoneStanding } from "./standing.js";

export const STRAY = { near: 130, far: 330, lost: 30, gold: (zone) => 15 + ZONES[zone].levels[1] * 4, xp: (level) => 40 + level * 25 };
const homeOf = (zone) => TOWNS.find((t) => t.zone === zone) ?? { ...CAMP_CENTER, name: "Wayfarer’s Camp" };
const atHome = (p, zone) => inSanctuary(p) && (zone === "stillwood" ? inCamp(p) : zoneAt(p.x, p.z) === zone);
const spots = new Map();
// A different place each day, the same for everyone: open ground a fair walk from the zone's town.
export function straySpot(zone, now) {
  const day = dayNumber(now),
    key = `${zone}:${day}`;
  if (spots.has(key)) return spots.get(key);
  if (spots.size > 60) spots.clear();
  const home = homeOf(zone),
    r = seeded(day * 131 + STRAYS.findIndex((s) => s.zone === zone) * 7919 + 17);
  let at = null;
  // The generator's first few numbers follow the seed too closely, so they're thrown away.
  for (let i = 0; i < 4; i++) r();
  for (let i = 0; !at && i < 20000; i++) {
    const a = r() * Math.PI * 2,
      d = STRAY.near + r() * (STRAY.far - STRAY.near),
      x = Math.round(home.x + Math.cos(a) * d),
      z = Math.round(home.z + Math.sin(a) * d);
    if (zoneAt(x, z) === zone && dryLand(x, z)) at = { x, z };
  }
  if (!at) throw Error(`Nowhere to be lost in ${zone}.`);
  spots.set(key, at);
  return at;
}
const open = (world) => STRAYS.filter((s) => !world.demo || world.demo.zones.includes(s.zone));
const homeToday = (p, zone, now) => p.strays?.day === questDay(now) && p.strays.zones.includes(zone);
const waiting = (world, p, now) => open(world).filter((s) => p.leading?.zone !== s.zone && !homeToday(p, s.zone, now)).map((s) => ({ ...s, ...straySpot(s.zone, now) }));
export const straysNear = (world, p, range, now) =>
  p.instance ? [] : waiting(world, p, now).filter((s) => Math.hypot(s.x - p.x, s.z - p.z) < range).map(({ id, zone, name, look, x, z }) => ({ id, zone, name, look, x, z }));

export function findStray(world, p, now, fail) {
  const s = p.instance ? null : waiting(world, p, now).find((s) => Math.hypot(s.x - p.x, s.z - p.z) <= STRAY_REACH);
  fail(!s, "There’s nobody lost within reach.");
  fail(p.travel, "You’re riding with the caravan.");
  fail((p.combatUntil ?? 0) > now, "Deal with the fight first.");
  fail(p.leading, `${strayOf(p.leading?.zone)?.name} is already following you. See them home first.`);
  world.dismount(p);
  world.breakRecall(p, now);
  p.leading = { zone: s.zone, x: p.x, z: p.z };
  return { message: `${s.name}: “${s.greet}” Walk them to ${homeOf(s.zone).name}, to the ${heading(p, homeOf(s.zone))}. They can’t keep up with a mount.` };
}
// Called once a second for everyone online.
export function followHome(world, p, now) {
  const l = p.leading;
  if (!l) return;
  const s = strayOf(l.zone),
    // A waystone or the Dungeon Finder carries you further in a second than anyone can walk.
    why = p.dead ? "you fell" : p.instance ? "you went underground" : p.travel || p.mounted ? "you rode on ahead" : Math.hypot(p.x - l.x, p.z - l.z) > STRAY.lost ? "you vanished" : null;
  if (why) {
    p.leading = null;
    world.system(p, `${s.name} loses you: ${why}. They’ll wait where you found them.`, now);
    return;
  }
  l.x = p.x;
  l.z = p.z;
  if (!atHome(p, l.zone)) return;
  p.leading = null;
  const day = questDay(now);
  if (p.strays?.day !== day) p.strays = { day, zones: [] };
  p.strays.zones.push(l.zone);
  tally(p, "strays");
  if (!p.tally[`stray:${l.zone}`]) tally(p, "strayZones");
  tally(p, `stray:${l.zone}`);
  zoneStanding(world, p, l.zone, "stray", now);
  // Experience follows the zone, but no more than a little above your own level.
  const gold = STRAY.gold(l.zone),
    xp = STRAY.xp(Math.min(ZONES[l.zone].levels[1], p.level + 3)),
    capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap;
  p.coins += gold;
  const spare = addExperience(p, xp, world.levelCap);
  world.system(p, `${s.name}: “${s.thanks}” (+${gold + spare} gold${capped ? "" : `, +${xp} experience`})`, now);
}
// /strays: who's lost today, and which way to look for the one in this zone.
export function listStrays(world, p, now) {
  const here = p.instance ? null : zoneAt(p.x, p.z),
    list = open(world);
  world.system(p, `Lost today (${list.filter((s) => homeToday(p, s.zone, now)).length} of ${list.length} seen home):`, now);
  for (const s of list) {
    const state = homeToday(p, s.zone, now) ? "✓" : "–",
      hint = p.leading?.zone === s.zone ? ` · following you to ${homeOf(s.zone).name}` : state === "–" && here === s.zone ? ` · last seen to the ${heading(p, straySpot(s.zone, now))} of here` : "";
    world.system(p, `${state} ${s.name} · ${ZONES[s.zone].name}${hint}`, now);
  }
  return { strays: list.map((s) => ({ zone: s.zone, home: homeToday(p, s.zone, now) })) };
}
