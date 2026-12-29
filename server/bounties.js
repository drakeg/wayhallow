// The bounty board (HW-231): three notices a day for creatures near your level. Take them from Orla
// Finch at camp; each pays out where you stand when it's done, and finishing all three pays again.
import { NPCS, addExperience, questDay } from "./content.js";
import { ZONES } from "../public/world-config.js";
import { ZONE_CREATURES } from "../public/creatures.js";
import { treasureZones } from "./treasure.js";
import { count as tally } from "./achievements.js";
import { zoneStanding } from "./standing.js";

export const BOUNTY = { required: 8, gold: (level) => 20 + level * 6, xp: (level) => 40 + level * 25 };
const BOARD = NPCS.find((n) => n.bounties);
const current = (p, now) => (p.bounties?.day === questDay(now) ? p.bounties : null);
// Today's three for this customer: different kinds, from the zones that suit them.
export function notices(world, p, now) {
  const d = new Date(now),
    day = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000),
    pool = treasureZones(p.level, world.demo).flatMap((zone) => ZONE_CREATURES[zone].map((c) => ({ ...c, zone }))),
    picked = [];
  for (let i = 0; picked.length < 3 && i < pool.length; i++) {
    // One step from a start that moves on each day: neighbours are different kinds.
    const c = pool[(day * 3 + i) % pool.length];
    if (!picked.some((o) => o.kind === c.kind)) picked.push(c);
  }
  return picked.map(({ kind, name, zone }) => {
    const level = ZONES[zone].levels[1];
    return { kind, name, zone, required: BOUNTY.required, progress: 0, gold: BOUNTY.gold(level), xp: BOUNTY.xp(level) };
  });
}
export const bountyOffer = (world, p, now) => ({ taken: !!current(p, now), list: current(p, now)?.list ?? notices(world, p, now) });
export const bountiesView = (p, now) => current(p, now)?.list ?? [];

export function takeBounties(world, p, now, fail) {
  fail(p.instance || Math.hypot(p.x - BOARD.x, p.z - BOARD.z) > 4.5, "Find the bounty board at Wayfarer’s Camp.");
  fail(current(p, now), "You’ve taken today’s notices. There’ll be three more tomorrow.");
  p.bounties = { day: questDay(now), list: notices(world, p, now) };
  return { message: `You take three notices: ${p.bounties.list.map((b) => `${b.required} × ${b.name}`).join(", ")}.` };
}
function pay(world, p, gold, xp, text, now) {
  p.coins += gold;
  const spare = addExperience(p, xp, world.levelCap);
  world.system(p, `${text}: ${gold + spare} gold${spare || p.level >= world.levelCap ? "" : ` and ${xp} experience`}.`, now);
}
// Called for everyone who earns credit for a kill out in the open.
export function noteBounty(world, p, e, now) {
  const b = current(p, now)?.list.find((b) => b.kind === e.kind && b.progress < b.required);
  if (!b) return;
  b.progress++;
  if (b.progress < b.required) return;
  tally(p, "bounties");
  pay(world, p, b.gold, b.xp, `Bounty paid for the ${b.name}`, now);
  zoneStanding(world, p, b.zone, "bounty", now);
  if (p.bounties.list.every((o) => o.progress >= o.required)) {
    const sum = (k) => Math.round(p.bounties.list.reduce((n, o) => n + o[k], 0) / 3);
    pay(world, p, sum("gold"), sum("xp"), "The board is clear", now);
  }
}
export function listBounties(world, p, now) {
  const list = bountiesView(p, now);
  world.system(p, list.length ? "Today’s bounties:" : "You have no bounties. Orla Finch at Wayfarer’s Camp has three a day.", now);
  for (const b of list) world.system(p, `${b.progress >= b.required ? "✓" : "–"} ${b.name}: ${b.progress} / ${b.required} · ${ZONES[b.zone].name}`, now);
  return { bounties: list };
}
