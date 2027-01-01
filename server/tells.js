// Telling blows (HW-293): a named creature in a fight gathers itself now and then, and comes down where
// its quarry was standing. The ground shows where. Step out of the ring, or stun it before it lands.
import { randomUUID } from "node:crypto";
import { mobStats } from "./combat.js";
import { count as tally } from "./achievements.js";

export const TELL = { first: 5000, every: 9000, delay: 1900, radius: 3.6, hit: 2.6 };
export const TELL_NAMES = {
  stillwood: "Tusk Toss", downs: "Gorse Leap", marsh: "Mud Wallow", frost: "White Pounce", crags: "Toll Hammer", ember: "Cinder Cough",
  gloam: "Snuffing Bite", dunes: "Sand Burst", reach: "Falling Star", moor: "Widow’s Wail", shard: "Facet Fall",
};
export class Tells {
  constructor(world) {
    this.world = world;
    this.list = [];
    // Each named creature's fight: when it next strikes, how many blows have landed, and on whom.
    this.fights = new Map();
  }
  // Called for every waking named creature, with whoever it's after (or nobody).
  mind(e, target, now) {
    if (!target) return void this.fights.delete(e.id);
    let f = this.fights.get(e.id);
    if (!f) this.fights.set(e.id, (f = { at: now + TELL.first, landed: 0, hit: new Set() }));
    if (now < f.at) return;
    f.at = now + TELL.every;
    const t = { id: randomUUID().slice(0, 8), x: target.x, z: target.z, radius: TELL.radius, explodeAt: now + TELL.delay, name: TELL_NAMES[e.named], damage: Math.round(mobStats(e.level).damage * TELL.hit) };
    this.list.push({ ...t, e });
    this.world.event("telegraph", { ...t, zone: null }, now);
  }
  tick(now, online) {
    if (!this.list.length) return;
    const due = this.list.filter((t) => now >= t.explodeAt);
    this.list = this.list.filter((t) => now < t.explodeAt && t.e.hp > 0);
    for (const { e, ...t } of due) {
      // Dead, run off or reeling: nothing comes of it.
      if (e.hp <= 0 || e.evading || (e.stunnedUntil ?? 0) > now) continue;
      const f = this.fights.get(e.id);
      if (f) f.landed++;
      for (const p of online)
        if (!p.dead && !p.instance && !p.travel && Math.hypot(p.x - t.x, p.z - t.z) <= t.radius) {
          f?.hit.add(p.id);
          this.world.hurtPlayer(p, t.damage, now, e, t.name);
        }
      this.world.event("ashfall", { x: t.x, z: t.z, radius: t.radius, name: t.name, zone: null }, now);
    }
  }
  // It's down. Anyone it swung at and never caught has earned something.
  fell(e, eligible) {
    const f = this.fights.get(e.id);
    this.fights.delete(e.id);
    this.list = this.list.filter((t) => t.e !== e);
    if (f?.landed) for (const q of eligible) if (!f.hit.has(q.id)) tally(q, "untouched");
  }
  near(p, range = 80) {
    return this.list.filter((t) => Math.hypot(t.x - p.x, t.z - p.z) < range).map(({ e, ...t }) => t);
  }
}
