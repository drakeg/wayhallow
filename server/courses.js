// Running courses (HW-301): a loop of flags in every zone, on foot or from the saddle. Touch the post to
// set off, pass each flag in turn and come back to it. Everybody keeps their own best, the world keeps
// the best of all, and the first finish of the day on each course pays.
import { ZONES, zoneAt, WORLD_LIMIT } from "../public/world-config.js";
import { MAX_LEVEL, insideHouse, lakeAt, townAt } from "../public/terrain.js";
import { COURSE, COURSE_NAMES, MEDALS, clockText, medalFor } from "../public/courses.js";
import { LAIRS, zoneSpot } from "./named.js";
import { SHRINES, heading } from "./shrines.js";
import { STONES } from "./trials.js";
import { addExperience, questDay } from "./content.js";
import { count as tally } from "./achievements.js";
import { zoneStanding } from "./standing.js";

export const RUN = { speed: 5, give: 4, leap: 15, gold: (zone) => 15 + ZONES[zone].levels[1] * 4, xp: (level) => 40 + level * 22 };
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Somewhere you could put a flag: in the zone, on dry land, out of everybody's kitchen.
const open = (zone, x, z) => Math.abs(x) < WORLD_LIMIT - 20 && Math.abs(z) < WORLD_LIMIT - 20 && zoneAt(x, z) === zone && !lakeAt(x, z, 3) && !insideHouse(x, z, 2) && !townAt(x, z, 4) && Math.hypot(x, z - 14) > 22;
// The whole way from one flag to the next.
const clear = (zone, a, b) => {
  const n = Math.ceil(gap(a, b) / 4);
  for (let i = 0; i <= n; i++) if (!open(zone, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
};
// The same loops in every world, clear of the zone's named creature and anything else you'd press F at.
export const COURSES = Object.entries(COURSE_NAMES).map(([zone, name], i) => {
  for (let seed = 9100 + i * 97; seed < 9100 + i * 97 + 4000; seed++) {
    const mid = zoneSpot(zone, seed),
      points = Array.from({ length: COURSE.gates + 1 }, (_, k) => {
        const a = (k / (COURSE.gates + 1)) * Math.PI * 2 + seed,
          r = 52 + 20 * Math.sin(seed * 1.7 + k * 2.4);
        return { x: Math.round(mid.x + Math.cos(a) * r), z: Math.round(mid.z + Math.sin(a) * r) };
      });
    if (gap(mid, LAIRS[zone]) < 110) continue;
    if ([...SHRINES, ...STONES].some((s) => points.some((p) => gap(p, s) < 14))) continue;
    if (!points.every((p, k) => clear(zone, p, points[(k + 1) % points.length]))) continue;
    const [post, ...gates] = points;
    return { id: `course-${zone}`, zone, name, ...post, gates, length: points.reduce((n, p, k) => n + gap(p, points[(k + 1) % points.length]), 0) };
  }
  throw Error(`No course fits in ${zone}.`);
});
const courses = (world) => COURSES.filter((c) => !world.demo || world.demo.zones.includes(c.zone));
const keyOf = (run) => `${run.ride ? "ride" : "foot"}:${run.zone}`;

export function courseAct(world, p, a, now, fail) {
  if (a.op === "stop") {
    fail(!p.run, "You aren’t running a course.");
    p.run = null;
    return { message: "You step off the course." };
  }
  if (a.op !== "start") return listCourses(world, p, now);
  const c = p.instance ? null : courses(world).find((c) => gap(p, c) <= COURSE.reach);
  fail(!c, "There’s no starting post within reach.");
  fail(p.travel, "You’re riding with the caravan.");
  fail((p.combatUntil ?? 0) > now, "Finish the fight you’re in first.");
  world.stopCasting(p, now);
  world.breakRecall(p, now);
  p.eating = null;
  p.run = { zone: c.zone, next: 0, startedAt: now, ride: !!p.mounted, x: p.x, z: p.z };
  return { message: `${c.name}: go! ${COURSE.gates} flags, and back to the post.` };
}
// Every step of the world, for anyone running.
export function mindRun(world, p, now) {
  const run = p.run;
  if (!run) return;
  const c = COURSES.find((c) => c.zone === run.zone),
    over = (why) => {
      p.run = null;
      world.system(p, `${c.name}: ${why}`, now);
    };
  // A leap is a waystone, a caravan or a friend's call: no way to run a race.
  if (p.dead || p.instance || p.travel || gap(p, run) > RUN.leap) return over("you’ve left the course.");
  if (now - run.startedAt > (c.length / RUN.speed) * 1000 * RUN.give) return over("the flags are coming in. Try again from the post.");
  Object.assign(run, { x: p.x, z: p.z });
  if (p.mounted) run.ride = true;
  if (gap(p, c.gates[run.next] ?? c) > COURSE.reach) return;
  if (run.next < COURSE.gates) return void run.next++;
  finish(world, p, c, run, now);
}
function finish(world, p, c, run, now) {
  p.run = null;
  const time = now - run.startedAt,
    key = keyOf(run),
    par = (c.length / (RUN.speed * (run.ride ? world.rideSpeed(p) : 1))) * 1000,
    medal = medalFor(time, par),
    best = p.courseTimes?.[key],
    record = world.courseRecords[key],
    had = p.courseMedals?.[c.zone] ?? 0;
  tally(p, "courses");
  if (!Object.keys(p.courseTimes ?? {}).some((k) => k.endsWith(`:${c.zone}`))) tally(p, "courseZones");
  if (!best || time < best) (p.courseTimes ??= {})[key] = time;
  if (medal > had) {
    (p.courseMedals ??= {})[c.zone] = medal;
    if (medal === 3) tally(p, "courseGolds");
  }
  world.system(p, `${c.name}, ${run.ride ? "riding" : "on foot"}: ${clockText(time)}${medal ? `, good for ${MEDALS[medal]}` : ""}.${best ? (time < best ? ` Your best yet: it was ${clockText(best)}.` : ` Your best is ${clockText(best)}.`) : ""}`, now);
  if (!record || time < record.time) {
    world.courseRecords[key] = { name: p.name, time };
    for (const q of world.online(now)) if (q !== p && q.faction === p.faction && !world.ignores(q, p)) world.system(q, `${p.name} has run ${c.name} ${run.ride ? "from the saddle" : "on foot"} faster than anybody: ${clockText(time)}.`, now);
    world.system(p, "Nobody in the world has done it faster.", now);
  }
  const day = questDay(now);
  if (p.coursesRun?.day !== day) p.coursesRun = { day, zones: [] };
  if (p.coursesRun.zones.includes(c.zone)) return;
  p.coursesRun.zones.push(c.zone);
  const gold = RUN.gold(c.zone),
    xp = RUN.xp(Math.min(ZONES[c.zone].levels[1], p.level + 3)),
    capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap;
  p.coins += gold;
  const spare = addExperience(p, xp, world.levelCap);
  zoneStanding(world, p, c.zone, "course", now);
  world.system(p, `First time round today: ${gold + spare} gold${capped ? "" : ` and ${xp} experience`}.`, now);
}
// /courses: your times, the world's, and the way to the one in this zone.
export function listCourses(world, p, now) {
  const list = courses(world);
  world.system(p, "Running courses, one in every zone:", now);
  for (const c of list) {
    const here = !p.instance && zoneAt(p.x, p.z) === c.zone,
      medal = p.courseMedals?.[c.zone],
      times = [["foot", "on foot"], ["ride", "riding"]].flatMap(([k, text]) => {
        const mine = p.courseTimes?.[`${k}:${c.zone}`],
          r = world.courseRecords[`${k}:${c.zone}`];
        return mine || r ? [`${text} ${mine ? clockText(mine) : "–"}${r ? ` (best of all ${clockText(r.time)}, ${r.name})` : ""}`] : [];
      });
    world.system(p, `${medal ? "✓" : "–"} ${c.name} · ${ZONES[c.zone].name}${medal ? ` · ${MEDALS[medal]}` : ""}${times.length ? ` · ${times.join(" · ")}` : ""}${here ? ` · ${Math.round(gap(p, c))} paces to the ${heading(p, c)}` : ""}`, now);
  }
  return { courses: list.map((c) => ({ zone: c.zone, medal: p.courseMedals?.[c.zone] ?? 0 })) };
}
// What the client is told: posts close enough to see, those you've run for the map, and your own run.
export const coursesNear = (world, p, range) => (p.instance ? [] : courses(world).filter((c) => gap(p, c) < range).map(({ id, zone, name, x, z }) => ({ id, zone, name, x, z })));
export const coursesKnown = (p, now) => COURSES.filter((c) => Object.keys(p.courseTimes ?? {}).some((k) => k.endsWith(`:${c.zone}`))).map((c) => ({ name: c.name, x: c.x, z: c.z, ready: !(p.coursesRun?.day === questDay(now) && p.coursesRun.zones.includes(c.zone)) }));
export function runView(p) {
  if (!p.run) return null;
  const c = COURSES.find((c) => c.zone === p.run.zone),
    flag = (i) => (({ x, z }) => ({ x, z }))(c.gates[i] ?? c);
  return { name: c.name, startedAt: p.run.startedAt, passed: p.run.next, of: COURSE.gates + 1, next: flag(p.run.next), then: p.run.next < COURSE.gates ? flag(p.run.next + 1) : null };
}
