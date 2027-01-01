// Fishing (HW-200): cast beside a pond, lake or mere, wait for a bite, and see what comes up.
// Moving, fighting or being hit reels the line in.
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
import { FISH, FISH_WEIGHT, waterAt } from "../public/fishing.js";
import { QUESTS } from "./content.js";
import { count as tally } from "./achievements.js";
import { fishUpMap } from "./treasure.js";
import { WEATHER } from "../public/weather.js";
import { zoneAt } from "../public/world-config.js";
import { enterWeighIn } from "./weighin.js";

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
  // They bite sooner in the rain (HW-251).
  const quick = WEATHER[world.weather(zoneAt(p.x, p.z), now).id].bite ?? 1;
  p.fishing = { water: water.name, startedAt: now, endsAt: now + Math.round((FISHING.castMin + Math.floor(world.random() * (FISHING.castMax - FISHING.castMin + 1))) * quick) };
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
  if (world.weather(zoneAt(p.x, p.z), now).id === "rain") tally(p, "rainFish", n);
  tally(p, `fish:${water.fish}`, n);
  const lb = weigh(world, p, water.fish);
  world.system(p, `You catch ${n > 1 ? `${n} × ` : ""}${fish.name}, ${lb.toFixed(2)} lb (${p.materials[water.fish]} in your pouch) · Fishing ${p.professions.fishing}/100.`, now);
  noteCatch(world, p, water.fish, lb, now);
  enterWeighIn(world, p, water.fish, lb, now);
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

// Every catch is weighed (HW-242). Most are small: a really heavy one is rare at any skill.
function weigh(world, p, kind) {
  const [lo, hi] = FISH_WEIGHT[kind];
  return Math.round((lo + (hi - lo) * world.random() ** 3) * 100) / 100;
}
function noteCatch(world, p, kind, lb, now) {
  const { name } = REAGENTS[kind],
    mine = (p.fishRecords ??= {})[kind] ?? 0,
    best = world.fishRecords[kind];
  if (lb >= FISH_WEIGHT[kind][1] * 0.75 && !p.tally.bigFish) tally(p, "bigFish");
  if (lb > mine) p.fishRecords[kind] = lb;
  if (!best || lb > best.lb) {
    world.fishRecords[kind] = { lb, name: p.name };
    // The first of its kind is nothing to shout about.
    if (best) for (const q of world.online(now)) world.system(q, `${q === p ? "You land" : `${p.name} lands`} the heaviest ${name} this world has seen: ${lb.toFixed(2)} lb! (It was ${best.name}’s, at ${best.lb.toFixed(2)}.)`, now);
  } else if (mine && lb > mine) world.system(p, `Your heaviest ${name} yet.`, now);
}
// /records: your heaviest of each fish, and the world's.
export function listRecords(world, p, now) {
  world.system(p, "Heaviest fish (yours · the world’s):", now);
  for (const kind of FISH) {
    const mine = p.fishRecords?.[kind],
      best = world.fishRecords[kind];
    if (mine || best) world.system(p, `${REAGENTS[kind].name}: ${mine ? `${mine.toFixed(2)} lb` : "none yet"} · ${best.lb.toFixed(2)} lb, ${best.name}`, now);
  }
  if (!Object.keys(world.fishRecords).length) world.system(p, "Nobody has landed one yet.", now);
  return { mine: p.fishRecords ?? {}, best: world.fishRecords };
}
