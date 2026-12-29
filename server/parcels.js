// Parcels (HW-261): caravan masters hand out up to three a day for a town further along the road. Carry
// one there yourself, on foot or in the saddle, for full pay. Send it by caravan, waystone or the
// Dungeon Finder and it still arrives, but it's worth half.
import { ZONES, zoneAt } from "../public/world-config.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { STOPS, route, stopById } from "./travel.js";
import { addExperience, questDay } from "./content.js";
import { heading } from "./shrines.js";
import { count as tally } from "./achievements.js";
import { STANDING, gainStanding } from "./standing.js";

export const PARCEL = { perDay: 3, near: 3, jump: 30, gold: (length, zone) => Math.round(10 + length / 15 + ZONES[zone].levels[1] * 3), xp: (level) => 60 + level * 35 };
const zoneOfStop = (s) => (s.id === "camp" ? "stillwood" : zoneAt(s.x, s.z));
const takenToday = (p, now) => (p.parcels?.day === questDay(now) ? p.parcels.n : 0);
const pay = (length, zone, level) => ({ gold: PARCEL.gold(length, zone), xp: PARCEL.xp(Math.min(ZONES[zone].levels[1], level + 3)) });
const lengths = new Map();
function roadLength(a, b) {
  const key = `${a}:${b}`;
  if (!lengths.has(key)) lengths.set(key, route(a, b)?.length ?? null);
  return lengths.get(key);
}
// Where this caravan master's next parcel is going: one of the nearest few towns you're ready for. It
// needn't be a town you've found.
export function parcelFor(world, p, from, now) {
  const list = STOPS.filter((s) => s.id !== from)
    .map((s) => ({ s, zone: zoneOfStop(s), length: roadLength(from, s.id) }))
    .filter((o) => o.length && ZONES[o.zone].levels[0] <= p.level + 1 && (!world.demo || world.demo.zones.includes(o.zone)))
    .sort((a, b) => a.length - b.length)
    .slice(0, PARCEL.near);
  if (!list.length) return null;
  const { s, zone, length } = list[(new Date(now).getDate() + takenToday(p, now)) % list.length];
  return { to: s.id, name: s.name, zone, length, ...pay(length, zone, p.level) };
}
// What a caravan master says about parcels.
export function parcelTalk(world, p, npc, now) {
  const left = Math.max(0, PARCEL.perDay - takenToday(p, now));
  return { carrying: parcelView(p), here: p.parcel?.to === npc.caravan, left, offer: p.parcel || !left ? null : parcelFor(world, p, npc.caravan, now) };
}
export function parcelView(p) {
  const s = p.parcel && stopById(p.parcel.to);
  return s ? { to: s.id, name: s.name, x: s.x, z: s.z, eased: !!p.parcel.eased } : null;
}
export function parcelAct(world, p, a, now, fail) {
  const c = p.parcel,
    s = c && stopById(c.to);
  if (a.op === "show" || a.op === "drop") {
    fail(!c, "You aren’t carrying a parcel. Any caravan master has one.");
    if (a.op === "drop") {
      p.parcel = null;
      return { message: `You leave the parcel for ${s.name} by the road. Somebody will see to it.` };
    }
    return { message: `A parcel for ${s.name}${p.instance ? "" : `, to the ${heading(p, s)}`}.${c.eased ? " It’s had an easy ride, so it’s worth half." : ""}` };
  }
  const npc = world.npcs.find((n) => n.id === p.talkedNpc && n.caravan);
  fail(!npc || p.instance || Math.hypot(p.x - npc.x, p.z - npc.z) > 4.5, "Speak to a caravan master.");
  if (a.op === "take") {
    fail(c, `You’re already carrying a parcel for ${s?.name}.`);
    fail(takenToday(p, now) >= PARCEL.perDay, "That’s all the parcels for today.");
    const o = parcelFor(world, p, npc.caravan, now);
    fail(!o, "Nothing for anywhere you’re ready to go. Come back at level 5.");
    p.parcels = { day: questDay(now), n: takenToday(p, now) + 1 };
    p.parcel = { to: o.to, zone: o.zone, length: o.length, x: p.x, z: p.z };
    return { message: `A parcel for ${o.name}, to the ${heading(p, stopById(o.to))}. Hand it to the caravan master there.` };
  }
  fail(a.op !== "deliver", "Choose take, deliver, show or drop.");
  fail(!c, "You aren’t carrying a parcel.");
  fail(c.to !== npc.caravan, `This parcel is for ${s.name}.`);
  const full = pay(c.length, c.zone, p.level),
    share = c.eased ? 0.5 : 1,
    gold = Math.round(full.gold * share),
    xp = Math.round(full.xp * share),
    capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap;
  p.parcel = null;
  p.coins += gold;
  const spare = addExperience(p, xp, world.levelCap);
  tally(p, "parcels");
  gainStanding(world, p, c.to, STANDING.parcel, now);
  return { message: `Signed for in ${s.name}: ${gold + spare} gold${capped ? "" : ` and ${xp} experience`}.` };
}
// Once a second: did you carry it, or was it carried?
export function mindParcel(world, p, now) {
  const c = p.parcel;
  if (!c || p.instance) return;
  const swept = p.travel || Math.hypot(p.x - c.x, p.z - c.z) > PARCEL.jump;
  c.x = p.x;
  c.z = p.z;
  if (!swept || c.eased || p.dead) return;
  c.eased = true;
  world.system(p, `The parcel for ${stopById(c.to).name} is having an easy ride. It’ll be worth half.`, now);
}
