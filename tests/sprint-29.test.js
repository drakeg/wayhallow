// Sprint 29: under the ✕.
// HW-210 treasure maps · HW-211 the vault · HW-212 tempering · HW-213 philtres · HW-214 forged charms
// HW-215 stirring lands · HW-216 work at camp · HW-217 supplies by the armful · HW-218 achievements · HW-219 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../server/world.js";
import { ITEMS, NPCS, QUESTS, describeItem, stats } from "../server/content.js";
import { PRICES, RECIPES, SMITH_RECIPES, slotsUsed, spareGear } from "../server/commerce.js";
import { PHILTRE_RECIPES, PHILTRE_TIME } from "../server/philtres.js";
import { MAX_TEMPER, temperCost } from "../server/tempering.js";
import { treasureGold, treasureZones } from "../server/treasure.js";
import { stirringZones } from "../public/stirring.js";
import { canDig } from "../public/treasure.js";
import { REAGENTS, isOre } from "../public/reagents.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { DEMO, ZONES, dryLand, inSanctuary, zoneAt } from "../public/world-config.js";
import { ITEM_ICONS, questPoint } from "../public/ui-model.js";

const T0 = new Date(2026, 11, 29, 12).getTime(),
  DAY = 86400000;
function hero(w, name, now = T0) {
  const a = w.join({ name, faction: "dawnward", classId: "warrior" }),
    p = w.players.get(a.id);
  p.seen = now;
  return { a, p, act: (x, t = now) => w.act(a.token, x, t) };
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o) => Object.assign(p, { x: o.x, z: o.z });
const gear = (id, template, more = {}) => ({ id, template, ...more });
const reload = (w) => new World(JSON.parse(JSON.stringify(w.save())));
const merchant = NPCS.find((n) => n.id === "merchant");
function atCounter(p) {
  at(p, merchant);
  p.talkedNpc = merchant.id;
}
// A beaten creature beside the player.
function fell(w, p, more, now = T0) {
  const e = { id: `e${Math.random()}`, name: "Test beast", kind: "thornhide", level: p.level, x: p.x, z: p.z, homeX: p.x, homeZ: p.z, hp: 0, maxHp: 60, zoneId: "stillwood", contributors: new Set([p.id]), threat: new Map(), ...more };
  w.loot = [];
  w.defeat(e, now);
  return w.loot.find((l) => l.ownerId === p.id);
}

test("HW-210: a map leads to open ground in a zone that suits its reader", () => {
  assert.deepEqual(treasureZones(1), ["stillwood"]);
  assert.ok(treasureZones(35).includes("shard") && !treasureZones(35).includes("downs"));
  for (let level = 1; level <= 10; level++) assert.ok(treasureZones(level, DEMO).every((z) => DEMO.zones.includes(z)));
  const w = new World({});
  for (const level of [1, 8, 16, 24, 35]) {
    const { p, act } = hero(w, `Reader ${level}`);
    p.level = level;
    p.inventory = [gear("m", "treasure-map"), gear("n", "treasure-map")];
    act({ type: "consume", item: "m" });
    const t = p.treasure;
    assert.ok(treasureZones(level).includes(t.zone) && zoneAt(t.x, t.z) === t.zone && dryLand(t.x, t.z) && !inSanctuary(t));
    assert.throws(() => act({ type: "consume", item: "n" }), /already following a map/);
    assert.equal(p.inventory.length, 1);
  }
});

test("HW-210: digging at the ✕ turns up a chest, once, and the map survives a restart", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Digger");
  w.enemies = [];
  w.random = () => 0.5; // no lucky whistle in the chest (HW-220)
  p.level = 8;
  assert.throws(() => act({ type: "dig" }), /no treasure map/);
  p.treasure = { zone: "downs", x: 700, z: 60 };
  assert.deepEqual(reload(w).players.get(p.id).treasure, p.treasure);
  assert.throws(() => act({ type: "dig" }), /nothing here/);
  assert.equal(canDig(w.state(a.token, 0, T0).self), false);
  at(p, { x: 702, z: 60 });
  assert.equal(canDig(w.state(a.token, 0, T0).self), true);
  p.combatUntil = T0 + 1;
  assert.throws(() => act({ type: "dig" }), /in combat/);
  p.combatUntil = 0;
  act({ type: "dig" });
  assert.throws(() => act({ type: "dig" }), /no treasure map/);
  const chest = w.loot[0];
  assert.deepEqual([chest.coins, ITEMS[chest.items[0].template].rarity, p.tally.treasures], [treasureGold("downs"), "Rare", 1]);
  act({ type: "loot", target: chest.id });
  assert.equal(p.inventory.length, 2);
});

test("HW-210: maps come from creatures worth fighting in the open, and can be given up", () => {
  const w = new World({}),
    { p, act } = hero(w, "Finder");
  w.random = () => 0;
  const has = (l) => l.items.some((i) => i.template === "treasure-map");
  assert.ok(has(fell(w, p, {})));
  p.level = 30;
  assert.ok(!has(fell(w, p, { level: 1 })), "not from creatures far beneath you");
  p.treasure = { zone: "shard", x: 0, z: 1500 };
  act({ type: "treasure" });
  assert.ok(said(p, /leads to The Shardfields, \d+ paces/));
  act({ type: "treasure", drop: true });
  assert.equal(p.treasure, null);
});

test("HW-211: the vault holds gear, whole stacks and herbs, at any merchant", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Saver");
  p.inventory = [gear("a", "warden-blade", { temper: 2, keep: true }), gear("b", "grove-coat"), ...Array.from({ length: 25 }, (_, i) => gear(`d${i}`, "healing-draught"))];
  p.equipment = { chest: "b" };
  p.materials.copper = 90;
  at(p, { x: 60, z: 0 });
  assert.equal(w.state(a.token, 0, T0).self.vault, null);
  assert.throws(() => act({ type: "vault", op: "store", item: "a" }), /Find a merchant/);
  atCounter(p);
  assert.throws(() => act({ type: "vault", op: "store", item: "b" }), /Take that off/);
  act({ type: "vault", op: "store", item: "a" });
  act({ type: "vault", op: "store", item: "d3" });
  act({ type: "vault", op: "store", item: "reagent-copper" });
  assert.deepEqual([p.inventory.length, p.materials.copper], [1, 0]);
  const w2 = reload(w),
    p2 = w2.players.get(p.id),
    v = w2.state(a.token, 0, T0).self.vault;
  assert.deepEqual([v.used, v.items.map((i) => [i.name, i.count]), v.pouch], [3, [["Warden’s iron blade +2", 1], ["Starleaf healing draught", 25]], { copper: 90 }]);
  p2.materials.copper = 50;
  const act2 = (x) => w2.act(a.token, x, T0);
  act2({ type: "vault", op: "take", item: "reagent-copper" });
  assert.deepEqual([p2.materials.copper, p2.vault.pouch.copper], [99, 41]);
  act2({ type: "vault", op: "take", item: "a" });
  assert.deepEqual(p2.inventory.at(-1), { id: "a", template: "warden-blade", temper: 2, keep: true });
  for (const item of ["reagent-toString", "reagent-", "zz", undefined, 5]) assert.throws(() => act2({ type: "vault", op: "take", item }));
  for (const quantity of [0, -5, 1.5, "3", 42]) assert.throws(() => act2({ type: "vault", op: "store", item: "reagent-copper", quantity: quantity === 42 ? 100 : quantity }), /Choose 1 to/);
});

test("HW-211: a full vault or a full bag refuses, and Starleaf for a quest stays put", () => {
  const w = new World({}),
    { p, act } = hero(w, "Hoarder");
  atCounter(p);
  p.vault = { items: Array.from({ length: 40 }, (_, i) => gear(`v${i}`, "warden-blade")), pouch: {} };
  p.inventory = Array.from({ length: 60 }, (_, i) => gear(`g${i}`, "grove-coat"));
  assert.throws(() => act({ type: "vault", op: "store", item: "g0" }), /vault is full/);
  assert.throws(() => act({ type: "vault", op: "take", item: "v0" }), /bag is full/);
  assert.deepEqual([p.vault.items.length, p.inventory.length], [40, 60]);
  p.quests.starleaf = { status: "ready", progress: 4 };
  p.materials.starleaf = 6;
  act({ type: "vault", op: "store", item: "reagent-starleaf" });
  assert.deepEqual([p.materials.starleaf, p.quests.starleaf.status], [4, "ready"]);
  assert.throws(() => act({ type: "vault", op: "store", item: "reagent-starleaf" }), /to spare/);
});

test("HW-212: a smith tempers gear to +3, for ore and gold, and it hits harder", () => {
  const w = new World({}),
    { p, act } = hero(w, "Smith");
  p.level = 35;
  p.inventory = [gear("a", "rosecore-warblade"), gear("d", "healing-draught")];
  p.equipment = { weapon: "a" };
  p.coins = 5000;
  p.materials.rosecore = 99;
  const temper = () => act({ type: "temper", item: "a" });
  assert.throws(temper, /Learn Blacksmithing/);
  p.professions.blacksmithing = 90;
  assert.throws(temper, /Blacksmithing 95/);
  p.professions.blacksmithing = 95;
  assert.throws(() => act({ type: "temper", item: "d" }), /Only gear/);
  const before = stats(p).damage,
    cost = temperCost(p.inventory[0]);
  p.materials.rosecore = cost.count - 1;
  assert.throws(temper, /You need 3 Rosecore/);
  p.materials.rosecore = 99;
  for (let n = 1; n <= MAX_TEMPER; n++) temper();
  assert.throws(temper, /any further/);
  assert.deepEqual([p.materials.rosecore, p.coins, p.tally.temperedFull], [99 - 3 - 6 - 9, 5000 - cost.gold * 6, 1]);
  const gain = Math.round(ITEMS["rosecore-warblade"].damage * 0.12);
  assert.equal(stats(p).damage, before + gain);
  const d = describeItem(p.inventory[0]);
  assert.deepEqual([d.name, d.damage, d.armor], ["Rosecore warblade +3", ITEMS["rosecore-warblade"].damage + gain, 0]);
  assert.equal(stats(reload(w).players.get(p.id)).damage, before + gain);
});

test("HW-212: every piece of gear can be tempered with real ore, and the temper survives a sale", () => {
  for (const [template, def] of Object.entries(ITEMS)) {
    const c = temperCost({ template });
    if (def.slot === "consumable") assert.equal(c, null);
    else assert.ok(isOre(c.ore) && c.gold > 0 && c.skill <= 95, template);
  }
  const w = new World({}),
    { p, act } = hero(w, "Seller");
  atCounter(p);
  p.inventory = [gear("a", "grove-coat", { temper: 1 })];
  assert.deepEqual(spareGear(p), [], "tempered gear isn’t swept up with the spares");
  act({ type: "sell", vendor: merchant.id, item: "a" });
  act({ type: "buyback", vendor: merchant.id, item: "a" });
  assert.deepEqual(p.inventory, [{ id: "a", template: "grove-coat", temper: 1 }]);
});

test("HW-213: philtres work for half an hour alongside a meal, and Alchemy reaches the cap", () => {
  for (const [id, r] of Object.entries(RECIPES)) {
    assert.ok(ITEMS[id].heal || ITEMS[id].philtre, id);
    if (r.philtre || r.skill > 80) {
      assert.ok(ITEM_ICONS[id], id);
      assert.ok(PRICES[id][1] > Object.entries(r.herbs).reduce((n, [h, c]) => n + REAGENTS[h].value * c, 0), `${id} is worth brewing`);
    }
  }
  for (const h of ["gravelace", "shardbloom"]) assert.ok(Object.values(RECIPES).some((r) => r.herbs[h]), h);
  assert.equal(Object.keys(PHILTRE_RECIPES).length, 5);
  const w = new World({}),
    { p, act } = hero(w, "Drinker");
  w.enemies = [];
  p.level = 32;
  p.wellFed = { template: "ghostfish-feast", until: T0 + 2 * PHILTRE_TIME };
  const before = stats(p);
  p.inventory = [gear("a", "philtre-moor"), gear("b", "philtre-facets"), gear("c", "philtre-facets")];
  act({ type: "consume", item: "a" });
  assert.equal(stats(p).maxHp, before.maxHp + 90);
  act({ type: "consume", item: "b" });
  assert.deepEqual(stats(p), { damage: before.damage + 8, armor: before.armor + 3, maxHp: before.maxHp });
  p.combatUntil = T0 + 1;
  assert.throws(() => act({ type: "consume", item: "c" }), /in combat/);
  p.combatUntil = 0;
  const w2 = reload(w),
    p2 = w2.players.get(p.id);
  p2.seen = T0 + PHILTRE_TIME;
  w2.tick(0.05, T0 + PHILTRE_TIME);
  assert.deepEqual([p2.philtre, stats(p2)], [null, before]);
  p.level = 31;
  assert.throws(() => act({ type: "consume", item: "c" }), /Requires level 32/);
});

test("HW-214: every ore makes a charm too, and forged gear no longer drops from creatures", () => {
  const charms = Object.entries(SMITH_RECIPES).filter(([, r]) => r.slot === "charm");
  assert.equal(charms.length, 7);
  for (const [id, r] of charms) assert.ok(ITEMS[id].slot === "charm" && ITEMS[id].damage > 0 && ITEMS[id].maxHp > 0 && PRICES[id][1] > 0 && r.level === ITEMS[id].level, id);
  const w = new World({});
  let n = 0;
  w.random = () => (n = (n * 7 + 3) % 1000) / 1000;
  for (let i = 0; i < 3000; i++) {
    const t = w.rollLoot({ level: 6 + (i % 30) });
    assert.ok(!t || !ITEMS[t].crafted, t);
  }
});

test("HW-215: two zones stir each day, the same for everyone, and every pairing comes round", () => {
  const seen = new Set();
  for (let d = -30; d < 60; d++) {
    const [near, far] = stirringZones(T0 + d * DAY);
    assert.ok(!ZONES[near].ring && ZONES[far].levels[1] >= 23, `${near} ${far}`);
    seen.add(`${near} ${far}`);
  }
  assert.equal(seen.size, 24);
  assert.deepEqual(stirringZones(T0), stirringZones(T0 + 3600000));
  for (let d = 0; d < 4; d++) assert.ok(stirringZones(T0 + d * DAY, DEMO).every((z) => DEMO.zones.includes(z)));
});

test("HW-215: creatures there give half again as much experience and gold", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Stirrer"),
    [near] = stirringZones(T0);
  w.random = () => 0.5;
  p.level = 12;
  const kill = (zoneId, more) => {
    p.xp = 0;
    const { coins } = fell(w, p, { zoneId, ...more });
    return [p.xp, coins];
  };
  const [xp, coins] = kill("stillwood"),
    more = kill(near);
  assert.deepEqual(more, [Math.round(xp * 1.5), Math.round(coins * 1.5)]);
  act({ type: "stirring" });
  assert.ok(said(p, /50% more experience and gold/));
  assert.deepEqual(w.state(a.token, 0, T0).stirring, stirringZones(T0));
});

test("HW-216: camp has daily gathering work and a weekly list of names", () => {
  for (const id of ["fill-the-satchel", "tally-the-ore", "three-names"]) {
    const n = NPCS.find((x) => x.id === QUESTS[id].npc);
    assert.equal(n.quest, id);
    for (const o of NPCS) if (o !== n) assert.ok(Math.hypot(o.x - n.x, o.z - n.z) >= 2, `${n.id} is too close to ${o.id}`);
  }
  const w = new World({}),
    { p, act } = hero(w, "Worker"),
    herb = w.resources.find((r) => !isOre(r.kind) && r.kind !== "starleaf"),
    vein = w.resources.find((r) => isOre(r.kind));
  w.random = () => 0.9;
  w.enemies = [];
  for (const id of ["fill-the-satchel", "tally-the-ore", "three-names"]) p.quests[id] = { status: "active", progress: QUESTS[id].required - 1 };
  at(p, herb);
  act({ type: "gather", target: herb.id });
  assert.deepEqual([p.quests["fill-the-satchel"].status, p.quests["tally-the-ore"].status], ["ready", "active"]);
  p.professions.mining = 1;
  at(p, vein);
  act({ type: "gather", target: vein.id });
  assert.equal(p.quests["tally-the-ore"].status, "ready");
  fell(w, p, {});
  assert.equal(p.quests["three-names"].status, "active");
  fell(w, p, { named: "stillwood" });
  assert.equal(p.quests["three-names"].status, "ready");
});

test("HW-216: the quest log points at the right thing to gather", () => {
  const s = { self: { x: 0, z: 0 }, npcs: NPCS, enemies: [], portals: [], resources: [{ id: 1, kind: "copper", x: 1, z: 0, available: true }, { id: 2, kind: "amberroot", x: 9, z: 0, available: true }] };
  assert.equal(questPoint(s, QUESTS["fill-the-satchel"], { status: "active" }).id, 2);
  assert.equal(questPoint(s, QUESTS["tally-the-ore"], { status: "active" }).id, 1);
  assert.equal(questPoint({ ...s, self: { ...s.self, lairs: [{ name: "Whitewake", x: 5, z: 5 }] } }, QUESTS["three-names"], { status: "active" }).name, "Whitewake");
});

test("HW-217: supplies are bought up to twenty at a time, all or nothing", () => {
  const w = new World({}),
    { p, act } = hero(w, "Buyer");
  atCounter(p);
  p.coins = 100;
  const buy = (template, quantity) => act({ type: "buy", vendor: merchant.id, template, quantity });
  assert.match(buy("travelers-bread", 20).message, /×20 for 60 gold/);
  assert.deepEqual([p.coins, p.inventory.length, slotsUsed(p)], [40, 20, 1]);
  assert.throws(() => buy("travelers-bread", 20), /Not enough gold/);
  for (const n of [0, -1, 21, 1.5, "5"]) assert.throws(() => buy("travelers-bread", n), /1 to 20/);
  assert.throws(() => buy("warden-blade", 2), /one piece/);
  assert.equal(p.coins, 40);
});

test("HW-218: treasure and tempering have achievements", () => {
  assert.equal(ACHIEVEMENT["treasure-10"].title, "the Treasure-Hunter");
  assert.equal(ACHIEVEMENT["treasure-1"].progress({ tally: { treasures: 2 } }), 2);
  assert.equal(ACHIEVEMENT["temper-3"].progress({ tally: { temperedFull: 1 } }), 1);
});

test("HW-219: buying back needs a free slot, and coin-only chests read properly", () => {
  const w = new World({}),
    { p, act } = hero(w, "Fixer");
  atCounter(p);
  p.coins = 100;
  p.inventory = Array.from({ length: 60 }, (_, i) => gear(`g${i}`, "warden-blade"));
  p.buyback = [{ id: "b", template: "grove-coat", price: 8 }];
  assert.throws(() => act({ type: "buyback", vendor: merchant.id, item: "b" }), /bag is full/);
  p.inventory = [];
  w.loot = [{ id: "l", ownerId: p.id, x: p.x, z: p.z, coins: 7, items: [], expiresAt: T0 + 1000, zone: null }];
  assert.equal(act({ type: "loot", target: "l" }).message, "Looted 7 gold.");
});
