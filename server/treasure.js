// Treasure maps (HW-210): a weathered map turns up on a fallen creature or tangled in a fishing line.
// Reading it marks one spot in a zone that suits you; dig there for a chest. One map at a time.
import { randomUUID } from "node:crypto";
import { ZONES } from "../public/world-config.js";
import { DIG_REACH } from "../public/treasure.js";
import { addExperience } from "./content.js";
import { slotsUsed } from "./commerce.js";
import { count as tally } from "./achievements.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { zoneSpot } from "./named.js";
import { findWhistle, WHISTLE } from "./companions.js";

export const TREASURE = { map: "treasure-map", kill: 0.02, named: 0.3, purse: 0.4, chestTime: 10 * 60000 };
export const treasureGold = (zone) => 40 + ZONES[zone].levels[1] * 8;
export const treasureXp = (zone) => 30 + ZONES[zone].levels[1] * 20;

// Zones neither far above the reader nor long behind them. The Stillwood is always there to fall back on.
export function treasureZones(level, demo = null) {
  const fit = Object.entries(ZONES)
    .filter(([id, z]) => z.levels[0] <= level + 1 && z.levels[1] >= Math.min(level, 35) - 5 && (!demo || demo.zones.includes(id)))
    .map(([id]) => id);
  return fit.length ? fit : ["stillwood"];
}
export function readMap(world, p, item, fail) {
  fail(p.instance, "There’s no making sense of a map down here.");
  fail(p.treasure, `You’re already following a map in ${ZONES[p.treasure?.zone]?.name}. Dig that one up first, or type /treasure drop.`);
  const zones = treasureZones(p.level, world.demo),
    zone = zones[Math.min(zones.length - 1, Math.floor(world.random() * zones.length))],
    { x, z } = zoneSpot(zone, 1 + Math.floor(world.random() * 2 ** 31));
  p.inventory = p.inventory.filter((i) => i !== item);
  p.treasure = { zone, x, z };
  return { message: `The map shows a spot in ${ZONES[zone].name}. It’s marked ✕ on your map (M).` };
}
// /treasure: where the map leads. /treasure drop: give up on it.
export function treasureInfo(world, p, a, now, fail) {
  fail(!p.treasure, "You aren’t following a treasure map. They turn up on creatures and in fishing lines.");
  const name = ZONES[p.treasure.zone].name;
  if (a.drop) {
    p.treasure = null;
    return { message: `You give up on the treasure in ${name}.` };
  }
  world.system(p, p.instance ? `Your map leads to ${name}.` : `Your map leads to ${name}, ${Math.round(Math.hypot(p.treasure.x - p.x, p.treasure.z - p.z))} paces from here.`, now);
  return { treasure: { ...p.treasure } };
}
export function dig(world, p, now, fail) {
  const t = p.treasure;
  fail(!t, "You have no treasure map to follow.");
  fail(p.instance || Math.hypot(t.x - p.x, t.z - p.z) > DIG_REACH, "There’s nothing here. Dig where your map is marked ✕.");
  fail(p.travel, "You’re riding with the caravan.");
  fail((p.combatUntil ?? 0) > now, "You can’t dig while in combat.");
  fail(p.casting, "Finish casting first.");
  world.dismount(p);
  world.breakRecall(p, now);
  p.eating = null;
  p.treasure = null;
  tally(p, "treasures");
  world.loot.push({
    id: randomUUID(), ownerId: p.id, x: t.x, z: t.z,
    coins: treasureGold(t.zone),
    items: [{ id: randomUUID(), template: world.zoneRare({ level: ZONES[t.zone].levels[1] }) }, { id: randomUUID(), template: "greater-draught" }, ...findWhistle(world, t.zone, WHISTLE.chest)],
    expiresAt: now + TREASURE.chestTime,
    zone: null,
  });
  const xp = treasureXp(t.zone),
    capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap;
  const gold = addExperience(p, xp, world.levelCap);
  return { message: `Your spade strikes wood: a buried chest!${capped ? (gold ? ` (+${gold} gold for the experience)` : "") : ` (+${xp} experience)`}` };
}
// A map from a purse in the water, if there's room for it.
export function fishUpMap(world, p, now) {
  if (world.random() >= TREASURE.purse || slotsUsed(p, TREASURE.map) > 60) return;
  p.inventory.push({ id: randomUUID(), template: TREASURE.map });
  world.system(p, "Folded inside it is a weathered treasure map. Read it from your bags.", now);
}
