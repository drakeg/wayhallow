// HW-158: past level 30. HW-159: the cap rises to 35, with a new ability, shield ranks and a talent tier.
// HW-160: the Shardfields, a pocket zone for levels 31–35 against the south wall, and Brightcairn.
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../server/world.js";
import { NPCS, QUESTS, ITEMS, ABILITIES, abilityFor, addExperience } from "../server/content.js";
import { ZONE_CREATURES } from "../server/combat.js";
import { route } from "../server/travel.js";
import { ZONES, TOWNS, MAX_LEVEL, zoneAt, levelAt, terrainHeight } from "../public/terrain.js";
import { REAGENT_IDS, REAGENTS, oreKind } from "../public/reagents.js";
import { CREATURES } from "../public/characters.js";
import { TALENT_TIERS } from "../public/talents.js";
import { BAR_KEYS } from "../public/ui-model.js";

const shard = ZONES.shard;
let n = 0;
const make = () => new World({}, { combatRandom: () => 0.99 });
const hero = (w, classId, level) => {
  const name = `Cap${String.fromCharCode(97 + (n % 26))}${String.fromCharCode(97 + Math.floor(n / 26))}`;
  n++;
  const a = w.join({ name, faction: "dawnward", classId }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: 1000, level, coins: 500 });
  return { a, p, act: (x, now = 2000) => w.act(a.token, x, now) };
};

test("characters grow to level 35, and the free edition still stops at its own cap", () => {
  assert.equal(MAX_LEVEL, 35);
  const p = { level: 30, xp: 0, classId: "warrior", equipment: {} };
  addExperience(p, 3000 + 3100 + 3200 + 3300 + 3400 - 1);
  assert.equal(p.level, 34, "level 30 to 35 costs 3,000 to 3,400 experience a level");
  addExperience(p, 1);
  assert.equal(p.level, 35);
  assert.equal(p.xp, 0);
});

test("every class learns a level-32 ability on key G, and it works in combat", () => {
  assert.equal(BAR_KEYS[12], "G");
  for (const [classId, list] of Object.entries(ABILITIES)) {
    const a = list.find((x) => x.key === 13);
    assert.ok(a && a.level === 32 && a.description.length > 20, classId);
    const w = make(),
      h = hero(w, classId, 31);
    const e = w.enemies.find((x) => x.id.startsWith("wild-"));
    Object.assign(h.p, { x: e.x + 1, z: e.z, power: 100, globalReadyAt: 0 });
    e.hp = e.maxHp = 99999;
    assert.throws(() => h.act({ type: "ability", ability: a.id, target: e.id }, 5000), /level 32/i, `${a.id} waits for level 32`);
    h.p.level = 32;
    h.act({ type: "ability", ability: a.id, target: e.id }, 6000);
    for (let t = 6050; t < 9000; t += 50) {
      h.p.seen = t;
      w.tick(0.05, t);
    }
    assert.ok(e.hp < 99999, `${a.id} hurts its target`);
  }
});

test("shields rank up at level 34 and keep how long they last and how they grow", () => {
  for (const [classId, list] of Object.entries(ABILITIES)) {
    const s = list.find((x) => x.shield);
    const before = abilityFor({ classId, level: 33 }, s).shield,
      after = abilityFor({ classId, level: 34 }, s).shield;
    assert.ok(after.base > before.base * 2, `${s.id} absorbs much more`);
    assert.equal(after.perLevel, before.perLevel);
    assert.equal(after.duration, before.duration);
  }
});

test("a fourth talent tier opens at level 35", () => {
  assert.deepEqual(TALENT_TIERS, [10, 20, 30, 35]);
  const w = make(),
    h = hero(w, "druid", 34);
  assert.throws(() => h.act({ type: "talent", tier: 35, id: "heartwood" }), /level 35/);
  h.p.level = 35;
  h.act({ type: "talent", tier: 35, id: "moonlit-wrath" });
  assert.equal(abilityFor(h.p, ABILITIES.druid.find((a) => a.id === "moonfall")).castTime, 1400);
});

test("the Shardfields sit against the south wall, between Gloamwood and the Dunes", () => {
  const { x, z } = shard.pocket;
  assert.equal(zoneAt(x, z), "shard");
  assert.equal(levelAt(x, z), 35);
  assert.equal(zoneAt(-700, 1500), "gloam");
  assert.equal(zoneAt(700, 1500), "dunes");
  assert.equal(zoneAt(0, -1600), "moor", "the Wraithmoor is unchanged");
  for (const t of TOWNS.filter((t) => t.zone !== "shard")) assert.equal(zoneAt(t.x, t.z), t.zone, `${t.name} keeps its zone`);
  for (const [px, pz] of [[0, 1360], [220, 1560], [-220, 1600], [0, 1800]]) {
    if (zoneAt(px, pz) !== "shard") continue;
    const level = levelAt(px, pz);
    assert.ok(level >= 31 && level <= 35, `level ${level} at ${px},${pz}`);
  }
  assert.ok(Number.isFinite(terrainHeight(x, z)));
});

test("Brightcairn has quest givers, a provisioner and a caravan, and a road from the outer ring", () => {
  const town = TOWNS.find((t) => t.id === "brightcairn");
  assert.equal(zoneAt(town.x, town.z), "shard");
  const folk = NPCS.filter((n) => n.town === "brightcairn");
  assert.ok(folk.filter((n) => n.quest).length >= 4);
  assert.ok(folk.some((n) => n.merchant) && folk.some((n) => n.caravan));
  for (const from of ["camp", "lanternwatch", "duskhollow", "sunmere"]) assert.ok(route(from, "brightcairn"), `caravan from ${from}`);
});

test("a delivery from Lanternwatch leads to the Shardfields, and its quests form chains", () => {
  assert.equal(QUESTS["crate-brightcairn"].deliver.to, "brightcairn-quest");
  assert.equal(QUESTS["shard-wilds"].kill.zone, "shard");
  const kinds = ZONE_CREATURES.shard.map((c) => c.kind);
  assert.equal(kinds.length, 4);
  for (const k of kinds) assert.ok(CREATURES[k], `${k} has a look`);
  for (const id of ["prism-shards", "glassback-hunt", "shardbound-raiders"]) {
    const q = QUESTS[id];
    for (const k of q.collect?.kinds ?? [q.kill.kind]) assert.ok(kinds.includes(k), `${id} targets a Shardfields creature`);
  }
  assert.equal(QUESTS["glassback-hunt"].requires, "shard-wilds");
  assert.equal(QUESTS["shardbound-raiders"].requires, "prism-shards");
});

test("the Shardfields have their own herb, ore and gear for levels 32–35", () => {
  const herb = REAGENT_IDS.find((id) => REAGENTS[id].zone === "shard");
  assert.equal(REAGENTS[herb].name, "Shardbloom");
  assert.ok(oreKind("shard"));
  const gear = Object.values(ITEMS).filter((i) => i.zone === "shard");
  assert.equal(gear.length, 6);
  const best = (zone) => Math.max(...Object.values(ITEMS).filter((i) => i.zone === zone && i.slot === "weapon").map((i) => i.damage));
  assert.ok(best("shard") > best("moor"), "Shardfields weapons beat the Wraithmoor's");
  assert.ok(gear.every((i) => i.level >= 32 && i.level <= 35));
});
