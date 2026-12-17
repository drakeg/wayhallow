// HW-155, HW-156: the Wraithmoor, a pocket zone for levels 28–30, and the Gravelight Catacombs.
import test from "node:test";
import assert from "node:assert/strict";
import { NPCS, QUESTS, ITEMS } from "../server/content.js";
import { BOSSES } from "../server/crypt.js";
import { ZONE_CREATURES } from "../server/combat.js";
import { route } from "../server/travel.js";
import { DUNGEONS } from "../public/dungeon-layout.js";
import { ZONES, TOWNS, zoneAt, levelAt, terrainHeight } from "../public/terrain.js";
import { REAGENT_IDS, REAGENTS, oreKind } from "../public/reagents.js";
import { CREATURES } from "../public/characters.js";

const moor = ZONES.moor;

test("the Wraithmoor sits against the north wall, between the Emberwaste and the Reach", () => {
  const { x, z } = moor.pocket;
  assert.equal(zoneAt(x, z), "moor");
  assert.equal(zoneAt(-700, -1500), "ember");
  assert.equal(zoneAt(700, -1500), "reach");
  // The rest of the Outer Ring keeps its quarters.
  assert.equal(zoneAt(-1040, -1020), "ember");
  assert.equal(zoneAt(1030, -1040), "reach");
  // Creatures grow tougher toward the heart of the moor.
  assert.equal(levelAt(x, z), 30);
  for (const [px, pz] of [[0, -1360], [220, -1560], [-220, -1600]]) {
    if (zoneAt(px, pz) !== "moor") continue;
    const level = levelAt(px, pz);
    assert.ok(level >= moor.levels[0] && level <= moor.levels[1], `level ${level} at ${px},${pz}`);
  }
  assert.ok(Number.isFinite(terrainHeight(x, z)));
});

test("Lanternwatch has quest givers, a provisioner and a caravan, and a road from the outer ring", () => {
  const town = TOWNS.find((t) => t.id === "lanternwatch");
  assert.equal(zoneAt(town.x, town.z), "moor");
  const folk = NPCS.filter((n) => n.town === "lanternwatch");
  assert.ok(folk.filter((n) => n.quest).length >= 4);
  assert.ok(folk.some((n) => n.merchant) && folk.some((n) => n.caravan));
  for (const from of ["camp", "starfall", "cinderhold"]) assert.ok(route(from, "lanternwatch"), `caravan from ${from}`);
});

test("a delivery from Starfall Rest leads to the moor, and its quests form chains", () => {
  assert.equal(QUESTS["oil-lanternwatch"].deliver.to, "lanternwatch-quest");
  assert.equal(QUESTS["moor-dead"].kill.zone, "moor");
  assert.equal(QUESTS["barrow-hounds"].requires, "moor-dead");
  assert.equal(QUESTS["shambler-rest"].requires, "lantern-glass");
  const kinds = ZONE_CREATURES.moor.map((c) => c.kind);
  for (const id of ["lantern-glass", "barrow-hounds", "shambler-rest"]) {
    const q = QUESTS[id];
    for (const k of q.collect?.kinds ?? [q.kill.kind]) assert.ok(kinds.includes(k), `${id} targets a moor creature`);
  }
  for (const k of [...kinds, "lantern-eater"]) assert.ok(CREATURES[k], `${k} has a model`);
});

test("the moor has its own herb and gear", () => {
  const herb = REAGENT_IDS.find((id) => REAGENTS[id].zone === "moor");
  assert.equal(REAGENTS[herb].name, "Gravelace");
  assert.ok(oreKind("moor"));
  assert.equal(Object.values(ITEMS).filter((i) => i.zone === "moor").length, 6);
});

test("the Gravelight Catacombs: a level 31–33 dungeon between the Observatory and the raids", () => {
  const d = DUNGEONS.gravelight;
  assert.equal(zoneAt(d.door.x, d.door.z), "moor");
  assert.ok(BOSSES.gravelight.mechanics.length >= 3 && BOSSES.gravelight.adds && BOSSES.gravelight.enrage);
  const epic = (dungeon, slot, raid = false) =>
    Object.values(ITEMS).find((i) => i.dungeon === dungeon && i.slot === slot && i.rarity === "Epic" && !!i.raid === raid);
  for (const slot of ["weapon", "chest", "charm"]) {
    const here = epic("gravelight", slot),
      below = epic("observatory", slot),
      raid = epic("sundered-spire", slot, true),
      power = (i) => i.damage + i.armor + i.maxHp;
    assert.ok(power(here) > power(below) && power(here) < power(raid), `${slot} sits between the Observatory and the raid`);
  }
  assert.ok(NPCS.some((n) => n.dungeon === "gravelight" && QUESTS[n.quest].boss === "gravelight"));
});
