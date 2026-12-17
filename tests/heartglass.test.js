// HW-161: the Heartglass Delve, a Shardfields dungeon for levels 33–35.
// HW-162: the Gravelight Catacombs and the raids retuned for the level cap of 35.
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../server/world.js";
import { BOSSES } from "../server/crypt.js";
import { ITEMS, NPCS, QUESTS } from "../server/content.js";
import { DUNGEON_LOOT } from "../server/content-world.js";
import { eligible } from "../server/finder.js";
import { mobStats } from "../server/combat.js";
import { ZONE_CREATURES } from "../server/combat.js";
import { DUNGEONS, walkableIn } from "../public/dungeon-layout.js";
import { ZONES, zoneAt, townAt, MAX_LEVEL } from "../public/terrain.js";
import { CREATURES } from "../public/characters.js";

const delve = DUNGEONS.heartglass;
const epic = (dungeon, slot, raid = false) =>
  Object.values(ITEMS).find((i) => i.dungeon === dungeon && i.slot === slot && i.rarity === "Epic" && !!i.raid === raid);
const power = (i) => i.damage + i.armor + i.maxHp;

test("the Heartglass Delve: a door in the Shardfields and a fight for levels 33–35", () => {
  assert.equal(zoneAt(delve.door.x, delve.door.z), "shard");
  assert.ok(!townAt(delve.door.x, delve.door.z, 40), "away from Brightcairn");
  assert.deepEqual([delve.levels[0], delve.bossLevel], [33, 35]);
  assert.equal(delve.bossLevel, MAX_LEVEL);
  const kinds = ZONE_CREATURES.shard.map((c) => c.kind);
  for (const [kind, x, z] of delve.packs.flat()) {
    assert.ok(kinds.includes(kind), `${kind} is a Shardfields creature`);
    assert.ok(walkableIn(delve, x, z));
  }
  assert.ok(CREATURES[delve.boss.kind], "the boss has a model");
  const fight = BOSSES.heartglass;
  assert.ok(fight.mechanics.length >= 3 && fight.adds && fight.enrage);
  assert.ok(eligible(32).includes("heartglass") && !eligible(31).includes("heartglass"));
  assert.ok(NPCS.some((n) => n.dungeon === "heartglass" && QUESTS[n.quest].boss === "heartglass"));
});

test("a level-33 group walks in and meets the Glass Mother", () => {
  const w = new World({}, { combatRandom: () => 0.99 }),
    a = w.join({ name: "Glasscutter", faction: "dawnward", classId: "warrior" }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: 1000, level: 33, x: delve.door.x, z: delve.door.z + 1 });
  w.act(a.token, { type: "enter" }, 2000);
  const inst = w.crypts.instances.get(p.instance);
  assert.equal(inst.dungeon, delve);
  assert.equal(inst.boss.level, 35);
});

test("each step up the ladder drops stronger Epics: Catacombs, then the Delve, then the raids", () => {
  for (const slot of ["weapon", "chest", "charm"]) {
    const catacombs = epic("gravelight", slot),
      here = epic("heartglass", slot),
      raid = epic("sundered-spire", slot, true);
    assert.ok(power(catacombs) < power(here) && power(here) < power(raid), `${slot}`);
  }
  assert.equal(DUNGEON_LOOT.heartglass.length, 3);
});

test("HW-162: the raids and the Catacombs are tuned for level 35", () => {
  const g = DUNGEONS.gravelight;
  assert.deepEqual([g.levels[0], g.bossLevel], [31, 33]);
  for (const id of ["sundered-spire", "molten-crown"]) {
    const r = DUNGEONS[id];
    assert.deepEqual(r.levels, [35, 35]);
    assert.equal(r.minLevel, 33);
    assert.ok(r.bosses.every((b) => b.level > MAX_LEVEL), `${r.name} bosses outlevel the cap`);
    for (let i = 0; i < 3; i++) for (const k of DUNGEON_LOOT[`${id}:${i}`]) assert.equal(ITEMS[k].level, 35);
  }
  // A level-35 creature swings harder and has more health than a level-30 one, so the fights grow with the cap.
  assert.ok(mobStats(36).damage > mobStats(31).damage && mobStats(36).maxHp > mobStats(31).maxHp);
  // The dungeons climb in step with the zones they sit in.
  assert.ok(g.levels[0] > ZONES.moor.levels[1] - 1 && delve.levels[0] > g.levels[0]);
});
