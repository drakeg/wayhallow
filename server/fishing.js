// Fishing (HW-200): cast beside a pond, lake or mere, wait for a bite, and see what comes up.
// Moving, fighting or being hit reels the line in.
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
import { waterAt } from "../public/fishing.js";
import { QUESTS } from "./content.js";
import { count as tally } from "./achievements.js";
import { fishUpMap } from "./treasure.js";

export const FISHING = { castMin: 5000, castMax: 9000, escape: 0.15, treasure: 0.03 };

export function cast(world, p, now, fail) {
  fail(!p.professions.fishing, "Learn Fishing from Angler Josse Tarrow at Wayfarer’s Camp first.");
  fail(p.instance, "There’s nothing to catch down here.");
  fail(p.travel, "You’re riding with the caravan.");
  fail((p.combatUntil ?? 0) > now, "You can’t fish while in combat.");
  fail(p.casting, "Finish casting first.");
  fail(p.fishing, "Your line is already in the water.");
  const water = waterAt(p.x, p.z);
  fail(!water, "Stand beside a pond, lake or mere to fish.");
  fail(p.professions.fishing < water.skill, `${water.name} needs Fishing ${water.skill}. You have ${p.professions.fishing}.`);
  fail(p.materials[water.fish] >= POUCH_LIMIT, `Your pouch can’t hold more ${REAGENTS[water.fish].name}.`);
  world.dismount(p);
  world.breakRecall(p, now);
  p.eating = null;
  p.autoAttack = null;
  p.input = { x: 0, z: 0 };
  p.fishing = { water: water.name, startedAt: now, endsAt: now + FISHING.castMin + Math.floor(world.random() * (FISHING.castMax - FISHING.castMin + 1)) };
  return { message: `You cast your line into ${water.name}…` };
}

export function reelIn(world, p, now, why) {
  if (!p.fishing) return;
  p.fishing = null;
  world.system(p, `You reel in your line${why ? ` (${why})` : ""}.`, now);
}

// Called each tick for a player with a line in the water.
export function bite(world, p, now) {
  if (!p.fishing || now < p.fishing.endsAt) return;
  p.fishing = null;
  const water = waterAt(p.x, p.z);
  if (!water) return;
  if (world.random() < FISHING.escape) return world.system(p, "A tug, a splash… it got away.", now);
  const skill = p.professions.fishing,
    fish = REAGENTS[water.fish],
    room = POUCH_LIMIT - p.materials[water.fish],
    n = Math.min(room, world.random() < skill / 250 ? 2 : 1);
  if (n < 1) return world.system(p, `Your pouch can’t hold more ${fish.name}.`, now);
  p.materials[water.fish] += n;
  p.professions.fishing = Math.max(skill, Math.min(world.professionCap, skill + 1));
  tally(p, "fished", n);
  tally(p, `fish:${water.fish}`, n);
  world.system(p, `You catch ${n > 1 ? `${n} × ` : ""}${fish.name} (${p.materials[water.fish]} in your pouch) · Fishing ${p.professions.fishing}/100.`, now);
  if (world.random() < FISHING.treasure) {
    const gold = 10 + skill;
    p.coins += gold;
    world.system(p, `Tangled in your line is a waterlogged purse: ${gold} gold!`, now);
    fishUpMap(world, p, now);
  }
  for (const [id, def] of Object.entries(QUESTS)) {
    const q = p.quests[id];
    if (!def.fish || q?.status !== "active") continue;
    q.progress = Math.min(def.required, q.progress + n);
    if (q.progress >= def.required) q.status = "ready";
  }
}
