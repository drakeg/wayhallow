// Calling a friend (HW-284): from a dungeon's door, call someone in your group to your side. They can say
// no, and they must have seen the country round about for themselves. And a way out for the stuck (HW-287).
import { ZONES, zoneAt } from "../public/world-config.js";
import { dungeonOf } from "../public/dungeon-layout.js";
import { toWorld } from "./crypt.js";
import { count as tally } from "./achievements.js";

export const CALL = { reach: 8, time: 60000, rest: 5 * 60000 };
export const STUCK = { rest: 10 * 60000 };
const online = (q, now) => now - q.seen < 15000;
const minutes = (ms) => `${Math.ceil(ms / 60000)} min`;

export function call(world, p, a, now, fail) {
  if (a.op === "accept" || a.op === "decline") return answer(world, p, a.op === "accept", now, fail);
  const d = p.instance ? null : world.crypts.doorNear(p, CALL.reach);
  fail(!world.parties.of(p), "You aren’t in a group.");
  fail(!d, "Stand at a dungeon’s door to call someone to it.");
  fail(p.travel || (p.combatUntil ?? 0) > now, "Not while you’re busy.");
  const want = typeof a.name === "string" ? a.name.trim().toLowerCase() : "",
    q = world.parties.members(p).find((q) => q !== p && q.name.toLowerCase() === want);
  fail(!q || !online(q, now), "Nobody by that name in your group is online.");
  fail(world.ignores(q, p), `${q.name} can’t be called just now.`);
  fail(!q.instance && Math.hypot(q.x - d.door.x, q.z - d.door.z) <= 30, `${q.name} is already here.`);
  const { name } = ZONES[zoneAt(d.door.x, d.door.z)];
  fail(!q.explored?.includes(name), `${q.name} has never been to ${name}. They’ll have to walk it once.`);
  fail((q.calledAt ?? -Infinity) + CALL.rest > now, `${q.name} was called a little while ago. Try again in ${minutes(q.calledAt + CALL.rest - now)}.`);
  fail(q.calling && q.calling.expiresAt > now, `${q.name} is already being called.`);
  q.calling = { from: p.name, by: p.id, party: p.partyId, dungeon: d.name, x: d.door.x, z: d.door.z, expiresAt: now + CALL.time };
  world.system(q, `${p.name} calls you to ${d.name}.`, now);
  return { message: `You call ${q.name} to ${d.name}.` };
}
function answer(world, p, yes, now, fail) {
  const c = p.calling,
    from = c && world.players.get(c.by);
  fail(!c || c.expiresAt <= now || c.party !== p.partyId, "Nobody is calling you.");
  if (!yes) {
    p.calling = null;
    if (from) world.system(from, `${p.name} can’t come just now.`, now);
    return { message: `You let ${c.from} know you can’t come.` };
  }
  fail(p.dead, "You are dead.");
  fail(p.instance, "Leave the dungeon first.");
  fail(p.travel, "Wait until the caravan stops.");
  fail((p.combatUntil ?? 0) > now, "Finish the fight first.");
  p.calling = null;
  p.calledAt = now;
  move(world, p, { x: c.x + (world.random() - 0.5) * 2, z: c.z - 2.5 }, now);
  if (from) {
    tally(from, "called");
    world.system(from, `${p.name} answers your call.`, now);
  }
  return { message: `You answer ${c.from}’s call, and find yourself at the door of ${c.dungeon}.` };
}
function move(world, p, to, now) {
  world.stopCasting(p, now);
  world.dismount(p);
  world.breakRecall(p, now);
  p.eating = null;
  p.autoAttack = null;
  p.input = { x: 0, z: 0 };
  Object.assign(p, to);
}
// /stuck: to the nearest graveyard, or a dungeon's entrance, none the worse for it.
export function unstick(world, p, now, fail) {
  fail(p.travel, "You’re riding with the caravan.");
  fail((p.combatUntil ?? 0) > now, "Finish the fight first.");
  const wait = (p.stuckAt ?? -Infinity) + STUCK.rest - now;
  fail(wait > 0, `You can do that again in ${minutes(wait)}.`);
  p.stuckAt = now;
  const d = p.instance && dungeonOf(p.instance);
  if (d) {
    move(world, p, toWorld(d.entry.x, d.entry.z, d), now);
    return { message: "You find your way back to the entrance." };
  }
  const g = world.graveyardFor(p);
  move(world, p, { x: g.x + (p.faction === "dawnward" ? -2 : 2), z: g.z - 2 }, now);
  return { message: `You work yourself loose and find your way to ${g.name}.` };
}
