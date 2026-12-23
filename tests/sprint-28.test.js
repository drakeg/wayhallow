// Sprint 28: by the water.
// HW-200 fishing · HW-201 cooking · HW-202 levelling dailies · HW-203 batches · HW-204 keep gear
// HW-205 share a quest · HW-206 achievements · HW-207 lairs on the map · HW-208 take gear off · HW-209 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../server/world.js";
import { ITEMS, NPCS, QUESTS, stats } from "../server/content.js";
import { PRICES, slotsUsed } from "../server/commerce.js";
import { COOK_RECIPES, WELL_FED } from "../server/cooking.js";
import { LAIRS } from "../server/named.js";
import { FISH, WATERS, waterAt } from "../public/fishing.js";
import { REAGENTS, isFish } from "../public/reagents.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { insideHouse, LAKES } from "../public/terrain.js";
import { ITEM_ICONS, bagItems, questPoint } from "../public/ui-model.js";

const T0 = new Date(2026, 11, 29, 12).getTime();
function hero(w, name, now = T0) {
  const a = w.join({ name, faction: "dawnward", classId: "warrior" }),
    p = w.players.get(a.id);
  p.seen = now;
  return { a, p, act: (x, t = now) => w.act(a.token, x, t) };
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o) => Object.assign(p, { x: o.x, z: o.z });
const angler = NPCS.find((n) => n.id === "angler");
const gear = (id, template, more = {}) => ({ id, template, ...more });
// Runs the world up to a moment, keeping these players online.
function until(w, t, ...ps) {
  for (const p of ps) p.seen = t;
  w.tick(0.05, t);
}

test("HW-200: every water but the lava has a fish, and the angler teaches at camp", () => {
  assert.deepEqual([...new Set(LAKES.filter((l) => !l.lava).map((l) => l.name))].filter((n) => !WATERS.some((w) => w.name === n)), []);
  for (const w of WATERS) assert.ok(isFish(w.fish) && !LAKES.find((l) => l.name === w.name)?.lava, w.name);
  assert.equal(FISH.length, 9);
  assert.equal(waterAt(-1320, -820), null, "nothing lives in the Cinder Pools");
  const w = new World({}),
    { p, act } = hero(w, "Pupil");
  at(p, angler);
  act({ type: "talk", target: "angler" });
  act({ type: "learn", vendor: "angler", profession: "fishing" });
  act({ type: "learn", vendor: "angler", profession: "cooking" });
  assert.deepEqual([p.professions.fishing, p.professions.cooking], [1, 1]);
  assert.throws(() => act({ type: "learn", vendor: "angler", profession: "mining" }), /Smith Bran/);
  assert.throws(() => act({ type: "learn", vendor: "angler", profession: "toString" }), /Choose a profession/);
});

test("HW-200: a cast takes a while, then lands a fish, skill and quest credit", () => {
  const w = new World({}),
    { p, act } = hero(w, "Fisher"),
    pond = WATERS[0];
  w.random = () => 0.5;
  w.enemies = [];
  p.level = 3;
  p.quests["days-catch"] = { status: "active", progress: 4 };
  at(p, { x: pond.x + pond.r, z: pond.z });
  assert.throws(() => act({ type: "fish" }), /Learn Fishing/);
  p.professions.fishing = 1;
  act({ type: "fish" });
  assert.throws(() => act({ type: "fish" }), /already in the water/);
  until(w, p.fishing.endsAt - 1, p);
  assert.equal(p.materials.perch, 0);
  until(w, p.fishing.endsAt, p);
  assert.deepEqual([p.materials.perch, p.professions.fishing, p.fishing, p.tally["fish:perch"]], [1, 2, null, 1]);
  assert.deepEqual(p.quests["days-catch"], { status: "ready", progress: 5 });
  assert.ok(said(p, /You catch Stillwater perch/));
});

test("HW-200: moving or a hit reels the line in, and harder waters need skill", () => {
  const w = new World({}),
    { p, act } = hero(w, "Novice"),
    [pond] = WATERS,
    mere = WATERS.find((x) => x.fish === "ghostfish");
  p.professions.fishing = 1;
  at(p, pond);
  act({ type: "fish" });
  act({ type: "input", x: 1, z: 0 });
  assert.equal(p.fishing, null);
  act({ type: "fish" });
  w.hurtPlayer(p, 5, T0, null, "Test");
  assert.equal(p.fishing, null);
  assert.throws(() => act({ type: "fish" }), /in combat/);
  p.combatUntil = 0;
  at(p, mere);
  assert.throws(() => act({ type: "fish" }), /needs Fishing 75/);
  at(p, { x: 70, z: 0 });
  assert.throws(() => act({ type: "fish" }), /Stand beside/);
});

test("HW-201: every meal can be made from fish that exist, sold, eaten and seen", () => {
  for (const [id, r] of Object.entries(COOK_RECIPES)) {
    for (const f of Object.keys(r.fish)) assert.ok(isFish(f), f);
    const cost = Object.entries(r.fish).reduce((n, [f, c]) => n + REAGENTS[f].value * c, 0);
    assert.ok(PRICES[id][1] > cost, `${id} is worth cooking`);
    assert.equal(PRICES[id][0], null);
    assert.ok(ITEMS[id].food && ITEM_ICONS[id], id);
  }
  for (const f of FISH) assert.ok(Object.values(COOK_RECIPES).some((r) => r.fish[f]), f);
});

test("HW-201: a meal leaves you well fed for half an hour, even across a restart", () => {
  const w = new World({}),
    { p, act } = hero(w, "Diner");
  w.enemies = [];
  p.inventory = [gear("m1", "perch-skewer"), gear("m2", "ghostfish-feast")];
  assert.throws(() => act({ type: "consume", item: "m2" }), /Requires level 30/);
  const before = stats(p);
  act({ type: "consume", item: "m1" });
  until(w, T0 + 1000, p);
  assert.equal(stats(p).maxHp, before.maxHp, "not until you've sat for a while");
  const fed = T0 + WELL_FED.delay;
  until(w, fed, p);
  assert.deepEqual([stats(p).maxHp, stats(p).damage], [before.maxHp + 12, before.damage + 1]);
  const w2 = new World(JSON.parse(JSON.stringify(w.save()))),
    p2 = w2.players.get(p.id);
  assert.equal(stats(p2).maxHp, before.maxHp + 12);
  p2.hp = stats(p2).maxHp;
  until(w2, fed + WELL_FED.duration, p2);
  assert.deepEqual([p2.wellFed, stats(p2).maxHp], [null, before.maxHp]);
  assert.ok(p2.hp <= before.maxHp);
});

test("HW-202: four more dailies on the road up, from givers with room around them", () => {
  for (const [id, zone, level] of [["keep-the-dykes", "marsh", 10], ["clear-the-pass", "crags", 16], ["hold-the-ash-line", "ember", 20], ["watch-the-wells", "dunes", 25], ["days-catch", undefined, 3]]) {
    const q = QUESTS[id],
      n = NPCS.find((x) => x.id === q.npc);
    assert.deepEqual([q.daily, q.kill?.zone, q.minLevel, n.quest], [true, zone, level, id]);
    assert.ok(!insideHouse(n.x, n.z), n.name);
    for (const o of NPCS) if (o !== n) assert.ok(Math.hypot(o.x - n.x, o.z - n.z) >= 2, `${n.id} is too close to ${o.id}`);
  }
});

test("HW-203: a batch is made whole or not at all", () => {
  const w = new World({}),
    { p, act } = hero(w, "Brewer");
  Object.assign(p.professions, { alchemy: 1, cooking: 1, blacksmithing: 0 });
  p.materials.starleaf = 10;
  assert.match(act({ type: "craft", recipe: "healing-draught", quantity: 5 }).message, /×5 · Alchemy 6/);
  assert.deepEqual([p.materials.starleaf, p.inventory.length], [0, 5]);
  p.materials.perch = 5;
  assert.throws(() => act({ type: "craft", recipe: "perch-skewer", quantity: 3 }), /You need 6 Stillwater perch/);
  assert.equal(p.materials.perch, 5);
  for (const quantity of [0, -1, 1.5, 21, "2"]) assert.throws(() => act({ type: "craft", recipe: "perch-skewer", quantity }), /1 to 20/);
  act({ type: "craft", recipe: "perch-skewer", quantity: 2 });
  assert.deepEqual([p.materials.perch, p.tally.cooked, p.professions.cooking], [1, 2, 3]);
});

test("HW-204: gear marked to keep can't be sold, mailed or traded, and stays marked", () => {
  const w = new World({}),
    { p, act } = hero(w, "Keeper"),
    other = hero(w, "Other"),
    npc = NPCS.find((n) => n.id === "merchant");
  at(p, npc);
  at(other.p, npc);
  p.talkedNpc = npc.id;
  p.coins = 5;
  p.inventory = [gear("a", "warden-blade"), gear("b", "grove-coat"), gear("d", "healing-draught")];
  act({ type: "keep", item: "a" });
  assert.throws(() => act({ type: "keep", item: "d" }), /Only gear/);
  assert.throws(() => act({ type: "sell", vendor: npc.id, item: "a" }), /marked that to keep/);
  assert.throws(() => act({ type: "mail", op: "send", to: "Other", item: "a" }), /marked that to keep/);
  act({ type: "trade", op: "request", name: "Other" });
  other.act({ type: "trade", op: "accept" });
  assert.throws(() => act({ type: "trade", op: "offer", items: ["a"] }), /marked that to keep/);
  act({ type: "trade", op: "cancel" });
  act({ type: "sell", vendor: npc.id, spare: true });
  assert.deepEqual(p.inventory.map((i) => i.id), ["a", "d"]);
  assert.equal(new World(JSON.parse(JSON.stringify(w.save()))).players.get(p.id).inventory[0].keep, true);
  act({ type: "keep", item: "a", keep: false });
  act({ type: "sell", vendor: npc.id, item: "a" });
});

test("HW-205: a quest is offered to group members nearby who can take it", () => {
  const w = new World({}),
    [one, two, low, far] = ["One", "Two", "Low", "Far"].map((n) => hero(w, n));
  one.p.quests.harrow = { status: "active", progress: 2 };
  const share = () => one.act({ type: "quest", quest: "walk-the-hedges", operation: "share" });
  assert.throws(share, /don’t have that quest/);
  one.p.quests["walk-the-hedges"] = { status: "active", progress: 2 };
  assert.throws(share, /Join a group/);
  for (const m of [two, low, far]) {
    one.act({ type: "party", op: "invite", name: m.p.name });
    m.act({ type: "party", op: "accept" });
  }
  two.p.level = far.p.level = 7;
  far.p.x += 200;
  assert.equal(share().message, "Offered “Walk the Hedges” to Two. Can’t take it right now: Low.");
  assert.deepEqual(w.state(two.a.token, 0, T0).self.questShare, { quest: "walk-the-hedges", from: "One", name: "Walk the Hedges" });
  assert.throws(() => two.act({ type: "quest", quest: "harrow", operation: "share-accept" }), /expired/);
  two.act({ type: "quest", quest: "walk-the-hedges", operation: "share-accept" });
  assert.deepEqual(two.p.quests["walk-the-hedges"], { status: "active", progress: 0 });
  assert.ok(said(one.p, /Two takes on/));
  assert.throws(() => far.act({ type: "quest", quest: "walk-the-hedges", operation: "share-accept" }), /expired/);
});

test("HW-206: fishing and cooking have achievements", () => {
  assert.equal(ACHIEVEMENT["fish-all"].progress({ tally: Object.fromEntries(FISH.map((f) => [`fish:${f}`, 1])) }), ACHIEVEMENT["fish-all"].goal);
  assert.deepEqual([ACHIEVEMENT["fishing-100"].title, ACHIEVEMENT["cooking-100"].title], ["the Angler", "the Cook"]);
  assert.equal(ACHIEVEMENT["cook-25"].progress({ tally: { cooked: 25 } }), 25);
});

test("HW-207: your map remembers the lairs of named creatures you've beaten, and only those", () => {
  const w = new World({}),
    { a, p } = hero(w, "Hunter");
  assert.deepEqual(w.state(a.token, 0, T0).self.lairs, []);
  p.tally = { "named:frost": 1 };
  assert.deepEqual(w.state(a.token, 0, T0).self.lairs, [{ name: "Whitewake", level: 16, zone: "frost", ...LAIRS.frost }]);
});

test("HW-208: gear can be taken off", () => {
  const w = new World({}),
    { p, act } = hero(w, "Changer"),
    bare = stats(p).maxHp;
  p.inventory = [gear("a", "grove-coat")];
  act({ type: "equip", item: "a" });
  p.hp = stats(p).maxHp;
  assert.match(act({ type: "unequip", slot: "chest" }).message, /Took off/);
  assert.deepEqual([p.equipment, p.hp, p.inventory.length], [{}, bare, 1]);
  for (const slot of ["chest", "__proto__", undefined]) assert.throws(() => act({ type: "unequip", slot }), /aren’t wearing/);
});

test("HW-209: stacks count as one slot when looting and taking mail", () => {
  const w = new World({}),
    { p, act } = hero(w, "Hoarder"),
    npc = NPCS.find((n) => n.id === "merchant");
  p.inventory = Array.from({ length: 65 }, (_, i) => gear(`d${i}`, "healing-draught"));
  assert.equal(slotsUsed(p), 4);
  w.loot.push({ id: "l", ownerId: p.id, x: p.x, z: p.z, coins: 1, items: [gear("x", "warden-blade")], expiresAt: T0 + 1000, zone: null });
  act({ type: "loot", target: "l" });
  at(p, npc);
  p.mail = [{ id: "m", from: "A", subject: "S", body: "", coins: 0, item: gear("y", "grove-coat"), sentAt: T0 }];
  act({ type: "mail", op: "take", id: "m" });
  assert.deepEqual(p.inventory.slice(-2).map((i) => i.id), ["x", "y"]);
  p.inventory = Array.from({ length: 60 }, (_, i) => gear(`g${i}`, "warden-blade"));
  p.mail[0].item = gear("z", "grove-coat");
  assert.throws(() => act({ type: "mail", op: "take", id: "m" }), /bag is full/);
});

test("HW-200, HW-209: the client points at water you can fish, and pouch items know what they are", () => {
  const s = { self: { x: 0, z: 0, professions: { fishing: 1 } }, npcs: NPCS, enemies: [], resources: [], portals: [] };
  assert.equal(questPoint(s, QUESTS["days-catch"], { status: "active" }).name, "Stillwater Pond");
  assert.equal(bagItems([], { pike: 2 })[0].kind, "pike");
});
