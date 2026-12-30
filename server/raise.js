// Helping up the fallen (HW-271): once the fight is over, anyone of your faction can get someone who has
// died back on their feet, right where they fell. It takes five quiet seconds.
import { RAISE } from "../public/raise.js";
import { stats } from "./content.js";
import { count as tally } from "./achievements.js";

const zoneOf = (o) => o?.instance ?? null;
const within = (p, q) => zoneOf(p) === zoneOf(q) && Math.hypot(p.x - q.x, p.z - q.z) <= RAISE.reach;
// Somebody in your group is still fighting close by.
const fighting = (world, p, now) => [p, ...world.parties.nearby(p, p.x, p.z, zoneOf(p))].some((q) => (q.combatUntil ?? 0) > now);

export function startRaise(world, p, a, now, fail) {
  const q = world.players.get(a.target);
  fail(!q?.dead || now - q.seen >= 15000 || q.faction !== p.faction || !within(p, q), "There’s nobody within reach to help up.");
  fail(p.travel, "You’re riding with the caravan.");
  fail(fighting(world, p, now), "Wait until the fight is over.");
  fail(p.casting, "Finish casting first.");
  world.dismount(p);
  world.breakRecall(p, now);
  p.eating = null;
  p.autoAttack = null;
  p.input = { x: 0, z: 0 };
  p.casting = { ability: "raise", name: `Helping ${q.name} up`, target: q.id, startedAt: now, endsAt: now + RAISE.time };
  world.system(q, `${p.name} is helping you up.`, now);
  return { message: `You kneel beside ${q.name}. Stay still.` };
}
// Every tick while it lasts.
export function mindRaise(world, p, now) {
  const q = world.players.get(p.casting.target);
  if (!q?.dead || !within(p, q) || fighting(world, p, now)) {
    p.casting = null;
    world.event("interrupt", { to: p.id, x: p.x, z: p.z, zone: zoneOf(p) }, now);
    return;
  }
  if (now < p.casting.endsAt) return;
  p.casting = null;
  q.dead = false;
  q.hp = Math.round(stats(q).maxHp * RAISE.health);
  q.power = q.classId === "warrior" ? 0 : 50;
  q.input = { x: 0, z: 0 };
  q.combatUntil = 0;
  tally(p, "raised");
  world.system(q, `${p.name} helps you to your feet.`, now);
  world.system(p, `You help ${q.name} up.`, now);
}
