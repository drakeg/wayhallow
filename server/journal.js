// The surveyor's journal (HW-230): where each loose page lies, and picking it up.
import { ZONES, zoneAt } from "../public/world-config.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { PAGES, PAGE_REACH } from "../public/journal.js";
import { LAIRS, zoneSpot } from "./named.js";
import { SHRINES, heading } from "./shrines.js";
import { addExperience } from "./content.js";
import { count as tally } from "./achievements.js";

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// The same places in every world: clear of lairs and shrines, and the two of a zone well apart.
export const PAGE_SPOTS = [];
for (const [i, { id, zone }] of PAGES.entries())
  for (let seed = 7300 + i * 53; ; seed++) {
    const at = zoneSpot(zone, seed);
    if (gap(at, LAIRS[zone]) < 70 || gap(at, SHRINES.find((s) => s.zone === zone)) < 40 || PAGE_SPOTS.some((o) => o.zone === zone && gap(o, at) < 90)) continue;
    PAGE_SPOTS.push({ id, zone, ...at });
    break;
  }
const has = (p, id) => !!p.pages?.includes(id);
const open = (world) => PAGE_SPOTS.filter((s) => !world.demo || world.demo.zones.includes(s.zone));
export const pagesNear = (world, p, range) => (p.instance ? [] : open(world).filter((s) => !has(p, s.id) && gap(p, s) < range).map(({ id, x, z }) => ({ id, x, z })));

export function takePage(world, p, now, fail) {
  const s = p.instance ? null : open(world).find((s) => !has(p, s.id) && gap(p, s) <= PAGE_REACH);
  fail(!s, "There’s no page within reach.");
  fail(p.travel, "You’re riding with the caravan.");
  fail((p.combatUntil ?? 0) > now, "You can’t stop to read while in combat.");
  world.dismount(p);
  world.breakRecall(p, now);
  (p.pages ??= []).push(s.id);
  tally(p, "pages");
  const xp = 20 + p.level * 12,
    capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap,
    gold = addExperience(p, xp, world.levelCap),
    page = PAGES.find((q) => q.id === s.id);
  return { message: `You pick up a loose page: “${page.title}”.${capped ? (gold ? ` (+${gold} gold)` : "") : ` (+${xp} experience)`} Read it in Achievements (Y), under Journal.`, page: s.id };
}
// /journal: how many you've found, and which way to look for those still lying in this zone.
export function listPages(world, p, now) {
  const list = open(world),
    here = p.instance ? null : zoneAt(p.x, p.z),
    left = list.filter((s) => s.zone === here && !has(p, s.id));
  world.system(p, `The surveyor’s journal: ${list.filter((s) => has(p, s.id)).length} of ${list.length} pages found.`, now);
  if (here) world.system(p, left.length ? `In ${ZONES[here].name}, look to the ${[...new Set(left.map((s) => heading(p, s)))].join(" and to the ")}.` : `No pages are left in ${ZONES[here].name}.`, now);
  return { found: p.pages ?? [], left: left.length };
}
