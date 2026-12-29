// Sprint 30: small company.
// HW-220 companions · HW-221 matched sets · HW-222 wayside shrines · HW-223 salvaging · HW-224 the peddler
// HW-225 the bestiary · HW-226 outfits · HW-227 the day's first descent · HW-228 achievements · HW-229 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { World, DESCENT } from "../server/world.js";
import { ITEMS, NPCS, describeItem, stats, wornSet } from "../server/content.js";
import { SETS } from "../server/content-world.js";
import { PRICES, SMITH_RECIPES } from "../server/commerce.js";
import { SHRINES } from "../server/shrines.js";
import { LAIRS } from "../server/named.js";
import { salvageYield } from "../server/salvage.js";
import { wares } from "../server/peddler.js";
import { DUNGEONS } from "../public/dungeon-layout.js";
import { COMPANIONS } from "../public/companions.js";
import { BESTIARY, quarryBonus } from "../public/bestiary.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { DEMO, ZONES, dryLand, inSanctuary, zoneAt } from "../public/world-config.js";
import { ITEM_ICONS } from "../public/ui-model.js";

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
const npc = (id) => NPCS.find((n) => n.id === id);
function visit(p, id) {
  at(p, npc(id));
  p.talkedNpc = id;
}
function fell(w, p, more = {}, now = T0) {
  const e = { id: `e${Math.random()}`, name: "Bristleback", kind: "bristleback", level: p.level, x: p.x, z: p.z, homeX: p.x, homeZ: p.z, hp: 0, maxHp: 60, zoneId: "stillwood", contributors: new Set([p.id]), threat: new Map(), ...more };
  w.loot = [];
  w.defeat(e, now);
  return w.loot.find((l) => l.ownerId === p.id);
}

test("HW-220: every zone has a companion, whose whistle can be learned once and lasts", () => {
  assert.deepEqual(COMPANIONS.map((c) => c.zone).sort(), Object.keys(ZONES).sort());
  for (const c of COMPANIONS) assert.ok(ITEMS[c.whistle].companion === c.id && PRICES[c.whistle][1] > 0 && ITEM_ICONS[c.whistle], c.id);
  const w = new World({}),
    { a, p, act } = hero(w, "Friend");
  assert.throws(() => act({ type: "companion", id: "piglet" }), /no companion by that name/);
  assert.throws(() => act({ type: "companion" }), /no companions yet/);
  p.inventory = [gear("a", "whistle-piglet"), gear("b", "whistle-piglet"), gear("c", "whistle-reed-newt")];
  act({ type: "consume", item: "a" });
  assert.throws(() => act({ type: "consume", item: "b" }), /already comes/);
  act({ type: "consume", item: "c" });
  assert.deepEqual([p.inventory.length, p.companion, p.companions], [1, "reed-newt", ["piglet", "reed-newt"]]);
  act({ type: "companion", id: "Bramble" });
  const w2 = reload(w),
    self = w2.state(a.token, 0, T0).players[0];
  assert.equal(self.companion, "piglet");
  assert.deepEqual(w2.players.get(p.id).companions, p.companions);
  act({ type: "companion", id: null });
  assert.equal(p.companion, null);
  for (const id of [5, {}, "constructor", "x".repeat(50)]) assert.throws(() => act({ type: "companion", id }));
});

test("HW-220: whistles come from chests and named creatures of the same zone", () => {
  const w = new World({}),
    { p, act } = hero(w, "Digger");
  w.random = () => 0;
  p.treasure = { zone: "downs", x: 700, z: 60 };
  at(p, p.treasure);
  act({ type: "dig" });
  assert.ok(w.loot[0].items.some((i) => i.template === "whistle-barley-pup"));
  assert.ok(fell(w, p, { named: "stillwood", kind: "thornhide" }).items.some((i) => i.template === "whistle-piglet"));
  assert.ok(!fell(w, p).items.some((i) => ITEMS[i.template].companion));
});

test("HW-221: every set has a weapon, chest and charm, and two or three pieces add a little", () => {
  for (const id of Object.keys(SETS))
    assert.deepEqual(Object.values(ITEMS).filter((i) => i.set === id).map((i) => i.slot).sort(), ["charm", "chest", "weapon"], id);
  assert.ok(Object.values(ITEMS).every((i) => !i.set || !i.dungeon), "boss treasure has no sets");
  const w = new World({}),
    { p, act } = hero(w, "Matcher"),
    ids = Object.keys(ITEMS).filter((k) => ITEMS[k].set === "shard-rare");
  p.level = 35;
  p.inventory = ids.map((t, i) => gear(`g${i}`, t));
  const plain = { damage: 88, maxHp: 440, armor: 0 },
    sum = (k, n) => plain[k] + ids.slice(0, n).reduce((t, i) => t + ITEMS[i][k], 0);
  act({ type: "equip", item: "g0" });
  assert.deepEqual([stats(p).damage, wornSet(p).pieces], [sum("damage", 1), 0]);
  act({ type: "equip", item: "g1" });
  assert.deepEqual([stats(p).maxHp, stats(p).damage], [Math.round(sum("maxHp", 2) * 1.04), sum("damage", 2)]);
  assert.ok(!p.tally?.matched);
  act({ type: "equip", item: "g2" });
  assert.deepEqual([stats(p).maxHp, stats(p).damage], [Math.round(sum("maxHp", 3) * 1.04), Math.round(sum("damage", 3) * 1.04)]);
  assert.equal(p.tally.matched, 1);
  assert.equal(describeItem(p.inventory[0]).setName, "Brightcairn finery");
});

test("HW-222: one shrine in every zone, on open ground, away from towns and lairs", () => {
  assert.equal(SHRINES.length, Object.keys(ZONES).length);
  for (const s of SHRINES) assert.ok(zoneAt(s.x, s.z) === s.zone && dryLand(s.x, s.z) && !inSanctuary(s) && Math.hypot(s.x - LAIRS[s.zone].x, s.z - LAIRS[s.zone].z) > 70, s.name);
});

test("HW-222: a shrine blesses once a day, and the blessing adds experience and gold", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Pilgrim"),
    s = SHRINES.find((x) => x.zone === "stillwood");
  w.enemies = [];
  w.random = () => 0.5;
  p.level = 12;
  const kill = () => {
    p.xp = 0;
    const { coins } = fell(w, p, { level: 12, zoneId: "nowhere" });
    return [p.xp, coins];
  };
  const [xp, coins] = kill();
  assert.throws(() => act({ type: "shrine" }), /no shrine within reach/);
  assert.equal(w.state(a.token, 0, T0).self.shrines.length, 0);
  at(p, { x: s.x - 200, z: s.z });
  act({ type: "shrines" });
  assert.ok(said(p, /0 of 11 found/) && said(p, /somewhere to the east/));
  at(p, s);
  p.combatUntil = T0 + 1;
  assert.throws(() => act({ type: "shrine" }), /in combat/);
  p.combatUntil = 0;
  assert.match(act({ type: "shrine" }).message, /\+205 experience/);
  assert.throws(() => act({ type: "shrine" }), /answered you today/);
  assert.deepEqual(kill(), [Math.round(xp * 1.1), Math.round(coins * 1.1)]);
  const w2 = reload(w),
    p2 = w2.players.get(p.id);
  assert.deepEqual([p2.blessing, p2.shrines], [p.blessing, p.shrines]);
  p2.seen = p.blessing.until;
  w2.tick(0.05, p.blessing.until);
  assert.equal(p2.blessing, null);
  p.combatUntil = 0;
  assert.doesNotMatch(act({ type: "shrine" }, T0 + DAY).message, /experience\)/);
  assert.equal(p.tally.shrines, 1);
});

test("HW-222: the free edition only has the shrines of its zones", () => {
  const w = new World({}, { demo: true }),
    { p, act } = hero(w, "Free");
  assert.deepEqual(act({ type: "shrines" }).shrines.map((s) => s.zone), DEMO.zones);
  at(p, SHRINES.find((s) => s.zone === "shard"));
  assert.throws(() => act({ type: "shrine" }), /no shrine/);
});

test("HW-223: smiths break gear down for its ore, but never at a profit on forged gear", () => {
  for (const [id, r] of Object.entries(SMITH_RECIPES)) assert.ok(salvageYield({ template: id }).count < Object.values(r.ores)[0], id);
  assert.equal(salvageYield({ template: "healing-draught" }), null);
  const w = new World({}),
    { p, act } = hero(w, "Breaker");
  p.inventory = [gear("a", "grove-coat"), gear("b", "thornblade", { temper: 3 }), gear("c", "grove-coat", { keep: true }), gear("d", "warden-blade"), gear("e", "healing-draught"), gear("f", "amber-charm")];
  p.equipment = { weapon: "d" };
  assert.throws(() => act({ type: "salvage", item: "a" }), /Learn Blacksmithing/);
  p.professions.blacksmithing = 1;
  assert.throws(() => act({ type: "salvage", item: "c" }), /marked that to keep/);
  assert.throws(() => act({ type: "salvage", item: "d" }), /Take that off/);
  assert.throws(() => act({ type: "salvage", item: "e" }), /Only gear/);
  act({ type: "salvage", item: "b" });
  assert.equal(p.materials.copper, 4 + 9);
  p.materials.copper = 97;
  assert.throws(() => act({ type: "salvage", spare: true }), /can’t hold 4 more/);
  assert.equal(p.inventory.length, 5);
  p.materials.copper = 0;
  act({ type: "salvage", spare: true });
  assert.deepEqual([p.materials.copper, p.inventory.map((i) => i.id)], [4, ["c", "d", "e"]]);
});

test("HW-224: the peddler's pack changes daily, suits its customer, and sells one of each", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Customer");
  for (const level of [1, 6, 9, 20, 35])
    for (let d = 0; d < 30; d++) {
      p.level = level;
      const list = wares(w, p, T0 + d * DAY);
      assert.equal(new Set(list.map((x) => x.template)).size, list.length);
      for (const x of list) assert.ok(ITEMS[x.template] && x.price > PRICES[x.template][1], x.template);
      for (const x of list) assert.ok(!ITEMS[x.template].level || ITEMS[x.template].level <= Math.max(3, level), x.template);
    }
  const names = (d) => wares(w, p, T0 + d * DAY).map((x) => x.template).join();
  assert.notEqual(names(0), names(1));
  at(p, { x: 60, z: 0 });
  assert.equal(w.state(a.token, 0, T0).self.wares, null);
  const [first] = wares(w, p, T0);
  assert.throws(() => act({ type: "peddle", template: first.template }), /Find the peddler/);
  visit(p, "peddler");
  assert.throws(() => act({ type: "peddle", template: first.template }), /Not enough gold/);
  p.coins = first.price * 2;
  act({ type: "peddle", template: first.template });
  assert.equal(p.coins, first.price);
  assert.throws(() => act({ type: "peddle", template: first.template }), /bought that today/);
  assert.ok(w.state(a.token, 0, T0).self.wares[0].sold);
  assert.ok(wares(reload(w), reload(w).players.get(p.id), T0)[0].sold);
  assert.ok(wares(w, p, T0 + DAY).every((x) => !x.sold));
  for (const template of ["warden-blade", undefined, "constructor"]) assert.throws(() => act({ type: "peddle", template }), /today’s pack/);
  for (const o of NPCS) if (o.id !== "peddler") assert.ok(Math.hypot(o.x - npc("peddler").x, o.z - npc("peddler").z) >= 2, o.id);
  const demo = new World({}, { demo: true });
  for (let d = 0; d < 11; d++) assert.ok(["whistle-piglet", "whistle-barley-pup"].includes(wares(demo, p, T0 + d * DAY).at(-1).template));
});

test("HW-225: the bestiary counts creatures in the open and rewards knowing them", () => {
  assert.equal(new Set(BESTIARY.map((b) => b.kind)).size, BESTIARY.length);
  const w = new World({}),
    { p } = hero(w, "Student");
  for (const e of w.enemies) assert.ok(e.practice || BESTIARY.some((b) => b.kind === e.kind), e.kind);
  p.tally = { "slain:bristleback": 24 };
  fell(w, p, { instance: "x" });
  assert.equal(p.tally["slain:bristleback"], 24);
  const target = () => ({ id: "t", kind: "bristleback", name: "Bristleback", level: 5, x: p.x, z: p.z, hp: 5000, maxHp: 5000, contributors: new Set(), threat: new Map() });
  let e = target();
  w.damageEnemy(p, e, 100, T0);
  assert.equal(e.hp, 4900);
  fell(w, p);
  assert.ok(said(p, /Familiar with the Bristleback: \+3%/));
  e = target();
  w.damageEnemy(p, e, 100, T0);
  assert.equal(e.hp, 4897);
  p.tally["slain:bristleback"] = 300;
  assert.deepEqual([quarryBonus(p, target()), quarryBonus(p, { ...target(), instance: "x" }), quarryBonus(p, { kind: "colossus" })], [0.1, 0, 0]);
});

test("HW-226: outfits are saved, worn and forgotten, and say what's missing", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Dresser");
  p.level = 10;
  p.inventory = [gear("a", "warden-blade"), gear("b", "grove-coat"), gear("c", "thornblade"), gear("d", "ironbark-mail")];
  const outfit = (op, name) => act({ type: "outfit", op, name });
  assert.throws(() => outfit("save", "Work"), /Put something on/);
  p.equipment = { weapon: "a", chest: "b" };
  outfit("save", "Work");
  p.equipment = { weapon: "c", chest: "d" };
  outfit("save", "Fight");
  outfit("wear", "work");
  assert.deepEqual(p.equipment, { weapon: "a", chest: "b" });
  assert.deepEqual(w.state(a.token, 0, T0).self.outfits.map((o) => [o.name, o.worn]), [["Work", true], ["Fight", false]]);
  p.inventory = p.inventory.filter((i) => i.id !== "d");
  const p2 = reload(w).players.get(p.id);
  assert.deepEqual(p2.outfits, p.outfits);
  assert.match(outfit("wear", "Fight").message, /Not in your bags: chest/);
  assert.deepEqual(p.equipment, { weapon: "c", chest: "b" });
  outfit("forget", "Work");
  assert.throws(() => outfit("wear", "Work"), /no outfit/);
  for (const name of ["", " ", "x".repeat(21), 5, undefined]) assert.throws(() => outfit("save", name), /Name the outfit/);
  for (let i = 0; i < 4; i++) outfit("save", `Extra ${i}`);
  assert.throws(() => outfit("save", "One more"), /Forget one first/);
});

test("HW-227: the first dungeon near your level each day pays extra", () => {
  const w = new World({}),
    { p } = hero(w, "Delver");
  p.level = 10;
  const barrow = DUNGEONS["harrow-barrow"],
    raid = Object.values(DUNGEONS).find((d) => d.raid);
  w.firstDescent(p, raid, T0);
  assert.equal(p.coins, 0);
  w.firstDescent(p, barrow, T0);
  const gold = barrow.bossLevel * DESCENT.gold;
  assert.equal(p.coins, gold);
  w.firstDescent(p, barrow, T0);
  assert.equal(p.coins, gold);
  assert.equal(reload(w).players.get(p.id).firstDescent, p.firstDescent);
  w.firstDescent(p, barrow, T0 + DAY);
  assert.equal(p.coins, gold * 2);
  p.level = 35;
  w.firstDescent(p, barrow, T0 + 2 * DAY);
  assert.equal(p.coins, gold * 2, "a dungeon far beneath you doesn’t use up the day");
});

test("HW-228: achievements for companions, sets, shrines and the bestiary", () => {
  assert.equal(ACHIEVEMENT["shrines-all"].goal, SHRINES.length);
  assert.equal(ACHIEVEMENT["companion-6"].progress({ tally: { companions: 4 } }), 4);
  assert.equal(ACHIEVEMENT["bestiary-10"].progress({ tally: { "slain:bristleback": 25, "slain:reedfang": 24 } }), 1);
  assert.equal(ACHIEVEMENT["bestiary-all"].goal, BESTIARY.length);
});

test("HW-229: supplies sell by the stack, and a full bag still takes the gold", () => {
  const w = new World({}),
    { p, act } = hero(w, "Seller");
  visit(p, "merchant");
  p.inventory = [...Array.from({ length: 25 }, (_, i) => gear(`d${i}`, "healing-draught")), gear("g", "grove-coat")];
  const sell = (item, quantity) => act({ type: "sell", vendor: "merchant", item, quantity });
  for (const n of [0, 26, 1.5, "3"]) assert.throws(() => sell("d0", n), /Sell 1 to 25/);
  assert.throws(() => sell("g", 2), /Sell 1 to 1/);
  sell("d3", 25);
  assert.deepEqual([p.coins, p.inventory.length, p.buyback.length], [50, 1, 25]);
  p.inventory = Array.from({ length: 60 }, (_, i) => gear(`g${i}`, "warden-blade"));
  w.loot = [{ id: "l", ownerId: p.id, x: p.x, z: p.z, coins: 7, items: [gear("n", "grove-coat")], expiresAt: T0 + 1000, zone: null }];
  assert.match(act({ type: "loot", target: "l" }).message, /Looted 7 gold\. Your bag is full: Grovekeeper’s coat left behind/);
  assert.throws(() => act({ type: "loot", target: "l" }), /bag is full/);
  p.inventory.pop();
  act({ type: "loot", target: "l" });
  assert.deepEqual([p.coins, p.inventory.length, w.loot.length], [57, 60, 0]);
});

test("HW-229: digging at the cap says what the experience became", () => {
  const w = new World({}),
    { p, act } = hero(w, "Capped");
  p.level = 35;
  p.treasure = { zone: "shard", x: 0, z: 1500 };
  at(p, p.treasure);
  w.enemies = [];
  assert.match(act({ type: "dig" }).message, /\+7 gold for the experience/);
});
