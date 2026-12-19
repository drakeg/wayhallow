// HW-163: Gharrowmaw retuned for the level cap of 35.
// HW-164: Rosecore, a Shardfields ore, and the last Blacksmithing tier.
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../server/world.js";
import { WORLD_BOSS } from "../server/worldboss.js";
import { SMITH_RECIPES } from "../server/commerce.js";
import { ITEMS } from "../server/content.js";
import { DUNGEON_LOOT } from "../server/content-world.js";
import { REAGENTS, oreKind } from "../public/reagents.js";
import { MAX_LEVEL } from "../public/terrain.js";

const power = (i) => i.damage + i.armor + i.maxHp;

test("HW-163: Gharrowmaw outlevels the cap and drops level-35 Epics", () => {
  assert.ok(WORLD_BOSS.level > MAX_LEVEL);
  for (const k of DUNGEON_LOOT["world-boss"]) assert.equal(ITEMS[k].level, MAX_LEVEL);
  const maul = ITEMS[DUNGEON_LOOT["world-boss"][0]],
    delve = Object.values(ITEMS).find((i) => i.dungeon === "heartglass" && i.slot === "weapon"),
    raid = Object.values(ITEMS).find((i) => i.dungeon === "sundered-spire" && i.raid && i.slot === "weapon");
  assert.ok(power(delve) < power(maul) && power(maul) < power(raid));
});

test("HW-164: Rosecore is the Shardfields ore; Starmetal stays in the Reach and the moor", () => {
  assert.equal(oreKind("shard"), "rosecore");
  assert.equal(oreKind("moor"), "starmetal");
  assert.equal(oreKind("reach"), "starmetal");
  const w = new World({}, { combatRandom: () => 0.99 });
  assert.ok(w.resources.some((r) => r.kind === "rosecore" && r.zone === "shard"));
  assert.ok(REAGENTS.rosecore.value > REAGENTS.starmetal.value);
});

test("HW-164: the Rosecore tier is the best crafted gear, and needs Blacksmithing 95", () => {
  const blade = SMITH_RECIPES["rosecore-warblade"],
    chest = SMITH_RECIPES["rosecore-carapace"];
  assert.deepEqual([blade.level, blade.skill, chest.slot], [34, 95, "chest"]);
  assert.deepEqual(blade.ores, { rosecore: 6, starmetal: 2 });
  assert.ok(power(ITEMS["rosecore-warblade"]) > power(ITEMS["starmetal-greatsword"]));
  const w = new World({}, { combatRandom: () => 0.99 }),
    a = w.join({ name: "Rosesmith", faction: "dawnward", classId: "warrior" }),
    p = w.players.get(a.id);
  p.seen = 1000;
  p.professions = { ...p.professions, blacksmithing: 1 };
  p.materials.rosecore = 20;
  p.materials.starmetal = 20;
  assert.throws(() => w.act(a.token, { type: "craft", recipe: "rosecore-warblade" }, 2000), /Blacksmithing 95/);
  p.professions.blacksmithing = 95;
  p.level = 34;
  w.act(a.token, { type: "craft", recipe: "rosecore-warblade" }, 4000);
  assert.ok(p.inventory.some((i) => i.template === "rosecore-warblade"));
  assert.equal(p.materials.rosecore, 14);
});
