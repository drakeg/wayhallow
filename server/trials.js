// Trial stones (HW-250). Whoever wakes one, and any of their group close by, face three waves of the
// zone's own creatures. It pays each person once a day. Fall or walk away, and the stone goes quiet.
import { randomUUID } from "node:crypto";
import { ZONES, zoneAt } from "../public/world-config.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { ZONE_CREATURES } from "../public/creatures.js";
import { TRIAL_NAMES, TRIAL_REACH, TRIAL_WAVES } from "../public/trials.js";
import { LAIRS, zoneSpot } from "./named.js";
import { SHRINES, heading } from "./shrines.js";
import { mobStats } from "./combat.js";
import { addExperience, itemName, questDay, stats } from "./content.js";
import { gemFor } from "./gems.js";
import { slotsUsed } from "./commerce.js";
import { count as tally } from "./achievements.js";
import { zoneStanding } from "./standing.js";

export const TRIAL = { ring: 9, stay: 40, pause: 4000, time: 8 * 60000, quiet: 60000, mend: 0.4, champion: { hp: 2.2, damage: 1.15 }, gold: (level) => 30 + level * 7, xp: (level) => 60 + level * 28 };
// The same places in every world, clear of the zone's named creature and its shrine.
export const STONES = Object.entries(TRIAL_NAMES).map(([zone, name], i) => {
  for (let seed = 7300 + i * 97; ; seed++) {
    const at = zoneSpot(zone, seed),
      shrine = SHRINES.find((s) => s.zone === zone);
    if (Math.hypot(at.x - LAIRS[zone].x, at.z - LAIRS[zone].z) > 70 && Math.hypot(at.x - shrine.x, at.z - shrine.z) > 50) return { id: `trial-${zone}`, zone, name, ...at };
  }
});
const away = (p, s) => Math.hypot(s.x - p.x, s.z - p.z);

export class Trials {
  constructor(world) {
    this.world = world;
    this.active = new Map(); // zone → the trial under way there
    this.quiet = new Map(); // zone → when the stone will answer again
  }
  open() {
    const { demo } = this.world;
    return STONES.filter((s) => !demo || demo.zones.includes(s.zone));
  }
  start(p, now, fail) {
    const s = p.instance ? null : this.open().find((s) => away(p, s) <= TRIAL_REACH);
    fail(!s, "There’s no trial stone within reach.");
    fail(p.travel, "You’re riding with the caravan.");
    fail((p.combatUntil ?? 0) > now, "Finish the fight you’re in first.");
    fail(this.active.has(s.zone), `${s.name} is already awake.`);
    fail(p.trials?.[s.zone] === questDay(now), `You’ve stood your trial at ${s.name} today. Come back tomorrow, or find another.`);
    fail((this.quiet.get(s.zone) ?? 0) > now, `${s.name} is still settling. Give it a minute.`);
    const { world } = this,
      stood = world.parties.nearby(p, s.x, s.z, null, 30).filter((q) => now - q.seen < 15000),
      [lo, hi] = ZONES[s.zone].levels;
    world.dismount(p);
    world.breakRecall(p, now);
    p.eating = null;
    // As hard as whoever woke it, within what the zone holds.
    const t = { stone: s, zone: s.zone, level: Math.max(lo, Math.min(hi, p.level)), size: Math.min(5, stood.length), stood: new Set(stood.map((q) => q.id)), fought: new Set(), wave: 0, enemies: [], nextAt: now + TRIAL.pause, endsAt: now + TRIAL.time };
    this.active.set(s.zone, t);
    for (const q of stood) if (q !== p) world.system(q, `${p.name} wakes ${s.name}. Stand ready!`, now);
    return { message: `${s.name} hums under your hand. Three waves: stand ready.` };
  }
  spawn(t, now) {
    const { world } = this,
      s = t.stone,
      kinds = ZONE_CREATURES[s.zone],
      last = t.wave === TRIAL_WAVES,
      count = t.size + (t.wave === 1 ? 0 : t.wave === 2 ? 1 : 0),
      plain = mobStats(t.level),
      turn = world.random() * Math.PI * 2;
    // Those already beaten have lain there long enough.
    this.clear(t);
    for (let i = 0; i < count; i++) {
      const type = kinds[(i + t.wave * 2) % kinds.length],
        champion = last && i === 0,
        a = turn + (i / count) * Math.PI * 2,
        x = s.x + Math.cos(a) * TRIAL.ring,
        z = s.z + Math.sin(a) * TRIAL.ring,
        maxHp = Math.round(plain.maxHp * (champion ? TRIAL.champion.hp : 1));
      t.enemies.push({
        id: `trial-${randomUUID().slice(0, 8)}`, trial: s.zone, kind: type.kind, name: champion ? `${type.name} champion` : type.name, zoneId: s.zone, level: t.level,
        x, z, homeX: x, homeZ: z, hp: maxHp, maxHp, ...(champion && { damageScale: TRIAL.champion.damage }),
        respawnAt: Infinity, lastAttack: 0, dots: [], stunnedUntil: 0, contributors: new Set(), threat: new Map(),
      });
    }
    world.enemies.push(...t.enemies);
    const here = this.standing(t, now);
    for (const e of t.enemies) for (const p of here) world.addThreat(e, p, 1, now);
    for (const p of here) world.system(p, last ? `${s.name}: the last wave, and its champion!` : `${s.name}: wave ${t.wave} of ${TRIAL_WAVES}.`, now);
  }
  standing(t, now) {
    return [...t.stood].map((id) => this.world.players.get(id)).filter((p) => p && !p.dead && !p.instance && now - p.seen < 15000 && away(p, t.stone) <= TRIAL.stay);
  }
  clear(t) {
    const gone = new Set(t.enemies);
    this.world.enemies = this.world.enemies.filter((e) => !gone.has(e));
    t.enemies = [];
  }
  // Once a second.
  tick(now) {
    for (const t of [...this.active.values()]) {
      if (t.won) {
        if (now >= t.nextAt) this.clear(t), this.active.delete(t.zone);
        continue;
      }
      if (!this.standing(t, now).length || now >= t.endsAt) {
        this.clear(t);
        this.active.delete(t.zone);
        this.quiet.set(t.zone, now + TRIAL.quiet);
        for (const id of t.stood) {
          const p = this.world.players.get(id);
          if (p) this.world.system(p, `${t.stone.name} goes quiet. You can try again in a minute.`, now);
        }
        continue;
      }
      if (t.nextAt && now >= t.nextAt) {
        t.nextAt = null;
        t.wave++;
        this.spawn(t, now);
      }
    }
  }
  // One of them has fallen; `eligible` earned credit for it.
  fell(e, eligible, now) {
    const t = this.active.get(e.trial);
    if (!t || t.won || !t.enemies.includes(e)) return;
    for (const p of eligible) t.fought.add(p.id);
    if (t.enemies.some((o) => o.hp > 0)) return;
    // The fallen lie a moment before they're cleared away.
    t.nextAt = now + TRIAL.pause;
    if (t.wave < TRIAL_WAVES) {
      // The stone steadies whoever's still standing.
      for (const p of this.standing(t, now)) {
        const { maxHp } = stats(p);
        p.hp = Math.min(maxHp, p.hp + maxHp * TRIAL.mend);
        if (p.classId !== "warrior") p.power = Math.min(100, p.power + 100 * TRIAL.mend);
      }
      return;
    }
    t.won = true;
    for (const id of t.fought) this.pay(this.world.players.get(id), t, now);
  }
  pay(p, t, now) {
    if (!p) return;
    const { world } = this,
      { name, zone } = t.stone,
      day = questDay(now);
    p.trials ??= {};
    if (p.trials[zone] === day) return world.system(p, `${name} is satisfied. It has paid you once today already.`, now);
    const first = !p.trials[zone],
      gold = TRIAL.gold(t.level),
      // As with strays, no more than a little above your own level.
      xp = TRIAL.xp(Math.min(t.level, p.level + 3)),
      capped = world.levelCap >= MAX_LEVEL && p.level >= world.levelCap;
    p.trials[zone] = day;
    p.coins += gold;
    const spare = addExperience(p, xp, world.levelCap);
    tally(p, "trials");
    if (first) tally(p, "trialZones");
    zoneStanding(world, p, zone, "trial", now);
    // The first time at each stone, a gem falls from it.
    let found = "";
    if (first) {
      const gem = gemFor(world, t.level);
      if (slotsUsed(p, gem.template) <= 60) {
        p.inventory.push(gem);
        found = ` A ${itemName(gem).toLowerCase()} falls from the stone.`;
      }
    }
    world.system(p, `${name} is satisfied: ${gold + spare} gold${capped ? "" : ` and ${xp} experience`}.${found}`, now);
  }
  // What the client is told: stones close enough to see, those you've beaten, and how yours is going.
  near(p, range) {
    return p.instance ? [] : this.open().filter((s) => away(p, s) < range).map((s) => ({ ...s, awake: this.active.has(s.zone) }));
  }
  known(p, now) {
    return STONES.filter((s) => p.trials?.[s.zone]).map((s) => ({ name: s.name, x: s.x, z: s.z, ready: p.trials[s.zone] !== questDay(now) }));
  }
  mine(p) {
    const t = [...this.active.values()].find((t) => t.stood.has(p.id));
    return t && !t.won ? { name: t.stone.name, wave: t.wave, of: TRIAL_WAVES, left: t.enemies.filter((e) => e.hp > 0).length } : null;
  }
  // /trials: which stones you've satisfied, and the way to the one in this zone.
  list(p, now) {
    const list = this.open(),
      here = p.instance ? null : zoneAt(p.x, p.z);
    this.world.system(p, `Trial stones (${list.filter((s) => p.trials?.[s.zone]).length} of ${list.length} satisfied):`, now);
    for (const s of list) {
      const day = p.trials?.[s.zone],
        [lo, hi] = ZONES[s.zone].levels;
      this.world.system(p, `${day ? "✓" : "–"} ${s.name} · ${ZONES[s.zone].name} · levels ${lo}–${hi}${day === questDay(now) ? " · done today" : here === s.zone ? ` · ${Math.round(away(p, s))} paces to the ${heading(p, s)}` : ""}`, now);
    }
    return { trials: list.map((s) => ({ zone: s.zone, done: !!p.trials?.[s.zone] })) };
  }
}
