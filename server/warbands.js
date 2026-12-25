// Ashen war bands (HW-234): now and then a company of raiders plants its banner in a zone where
// someone is adventuring. Break it before it marches on, and everyone who fought is paid.
import { ZONES, levelAt } from "../public/world-config.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { UNDEAD } from "../public/creatures.js";
import { LAIRS, zoneSpot } from "./named.js";
import { treasureZones } from "./treasure.js";
import { addExperience } from "./content.js";
import { mobStats } from "./combat.js";
import { count as tally } from "./achievements.js";

export const WARBAND = { first: 8 * 60000, every: 25 * 60000, stay: 20 * 60000, size: 6, ring: 13, captainHp: 3, captainDamage: 1.25, gold: (level) => 60 + level * 10, xp: (level) => 60 + level * 40 };
const CAPTAINS = ["Captain Sorrel Ash", "Captain Dray Holloweye", "Captain Ivane Cold-Hearth", "Captain Mott the Unburied", "Captain Kestrin Pale"];

export class Warbands {
  constructor(world) {
    this.world = world;
    this.band = null;
    this.nextAt = null;
    this.count = 0;
  }
  tick(now, online) {
    // Counted from the first tick, so a world that has been asleep doesn't wake to a raid.
    this.nextAt ??= now + WARBAND.first;
    if (this.band && now >= this.band.leavesAt && !this.band.enemies.some((e) => e.hp > 0 && e.threat.size)) return this.end(now, `The Ashen war band in ${ZONES[this.band.zone].name} breaks camp and marches on.`);
    if (this.band || now < this.nextAt) return;
    const near = online.filter((p) => !p.dead);
    if (near.length) this.muster(near[Math.floor(this.world.random() * near.length)], now);
  }
  tell(text, now) {
    for (const p of this.world.online(now)) this.world.system(p, text, now);
  }
  muster(p, now) {
    const { random, demo } = this.world,
      zones = treasureZones(p.level, demo),
      zone = zones[Math.min(zones.length - 1, Math.floor(random() * zones.length))];
    let at;
    // Clear of the named creature's lair, and not on top of anybody.
    for (let i = 0; i < 40; i++) {
      at = zoneSpot(zone, 1 + Math.floor(random() * 2 ** 31) + i);
      if (Math.hypot(at.x - LAIRS[zone].x, at.z - LAIRS[zone].z) > 70 && ![...this.world.players.values()].some((q) => !q.instance && Math.hypot(q.x - at.x, q.z - at.z) < 40)) break;
    }
    const n = ++this.count,
      id = `band-${now.toString(36)}-${n}`,
      make = (i, x, z, type, level, captain) => {
        const maxHp = mobStats(level).maxHp * (captain ? WARBAND.captainHp : 1);
        return {
          id: `${id}-${i}`, band: id, captain, kind: type.kind, name: captain ? CAPTAINS[(n - 1) % CAPTAINS.length] : type.name, zoneId: zone, level,
          x, z, homeX: x, homeZ: z, hp: maxHp, maxHp, ...(captain && { damageScale: WARBAND.captainDamage }),
          respawnAt: Infinity, lastAttack: 0, dots: [], stunnedUntil: 0, contributors: new Set(), threat: new Map(),
        };
      },
      top = ZONES[zone].levels[1],
      enemies = [make(0, at.x, at.z, UNDEAD[1], top, true)];
    // Spread out, so a lone adventurer can draw them off one at a time.
    for (let i = 0; i < WARBAND.size; i++) {
      const a = (i / WARBAND.size) * Math.PI * 2,
        x = at.x + Math.cos(a) * WARBAND.ring,
        z = at.z + Math.sin(a) * WARBAND.ring;
      enemies.push(make(i + 1, x, z, UNDEAD[i % UNDEAD.length], levelAt(x, z), false));
    }
    this.band = { id, zone, level: top, x: at.x, z: at.z, enemies, fought: new Set(), leavesAt: now + WARBAND.stay };
    this.world.enemies.push(...enemies);
    this.tell(`An Ashen war band has planted its banner in ${ZONES[zone].name}. Break it before it marches on! It’s marked on your map.`, now);
    return this.band;
  }
  // One of them has fallen; `eligible` earned credit for it.
  fell(e, eligible, now) {
    const b = this.band;
    if (!b || e.band !== b.id) return;
    for (const p of eligible) b.fought.add(p.id);
    if (b.enemies.some((o) => o.hp > 0)) return;
    const { levelCap, players } = this.world;
    for (const p of [...b.fought].map((id) => players.get(id)).filter(Boolean)) {
      tally(p, "warbands");
      const gold = WARBAND.gold(b.level),
        xp = WARBAND.xp(b.level),
        capped = levelCap >= MAX_LEVEL && p.level >= levelCap;
      p.coins += gold;
      const spare = addExperience(p, xp, levelCap);
      this.world.system(p, `The war band is broken! Your share: ${gold + spare} gold${capped ? "" : ` and ${xp} experience`}.`, now);
    }
    this.end(now, `The Ashen banner in ${ZONES[b.zone].name} has been thrown down.`);
  }
  end(now, text) {
    const { enemies } = this.band,
      gone = new Set(enemies.filter((e) => e.hp > 0));
    // The fallen stay a moment longer, so everyone sees them drop.
    this.world.enemies = this.world.enemies.filter((e) => !gone.has(e) && (!e.band || e.band === this.band.id));
    this.band = null;
    this.nextAt = now + WARBAND.every;
    this.tell(text, now);
  }
  where() {
    const b = this.band;
    return b && { zone: b.zone, x: Math.round(b.x), z: Math.round(b.z), left: b.enemies.filter((e) => e.hp > 0).length, of: b.enemies.length, leavesAt: b.leavesAt };
  }
}
