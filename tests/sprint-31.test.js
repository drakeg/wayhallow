// Sprint 31: the surveyor's road.
// HW-230 the journal · HW-231 bounties · HW-232 swift riding · HW-233 the deep descent · HW-234 war bands
// HW-235 gestures · HW-236 the zone ledger · HW-237 store everything · HW-238 achievements · HW-239 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../server/world.js";
import { ITEMS, NPCS, stats } from "../server/content.js";
import { PAGE_SPOTS } from "../server/journal.js";
import { BOUNTY, notices } from "../server/bounties.js";
import { WARBAND } from "../server/warbands.js";
import { DEEP } from "../server/crypt.js";
import { RIDING } from "../server/travel.js";
import { DUNGEON_LOOT } from "../server/content-world.js";
import { applyLevel } from "../server/combat.js";
import { DUNGEON_LIST, DUNGEONS } from "../public/dungeon-layout.js";
import { PAGES } from "../public/journal.js";
import { GESTURES } from "../public/gestures.js";
import { BESTIARY } from "../public/bestiary.js";
import { ledger, ledgerGold, zoneDone } from "../public/ledger.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { DEMO, ZONES, dryLand, inSanctuary, zoneAt } from "../public/world-config.js";

const T0 = new Date(2026, 11, 29, 12).getTime(),
  DAY = 86400000;
function hero(w, name, level = 1, now = T0) {
  const a = w.join({ name, faction: "dawnward", classId: "warrior" }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: now, level });
  p.hp = stats(p).maxHp;
  return { a, p, act: (x, t = now) => w.act(a.token, x, t) };
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o) => Object.assign(p, { x: o.x, z: o.z });
const reload = (w) => new World(JSON.parse(JSON.stringify(w.save())));
const visit = (p, id) => (at(p, NPCS.find((n) => n.id === id)), (p.talkedNpc = id));
const fell = (w, p, more = {}, now = T0) =>
  w.defeat({ id: `e${Math.random()}`, name: "Thing", kind: "bristleback", level: p.level, x: p.x, z: p.z, homeX: p.x, homeZ: p.z, hp: 0, maxHp: 60, zoneId: "downs", contributors: new Set([p.id]), threat: new Map(), ...more }, now);

test("HW-230: two pages lie in every zone, on open ground and well apart", () => {
  assert.deepEqual(PAGE_SPOTS.map((s) => s.id), PAGES.map((p) => p.id));
  for (const z of Object.keys(ZONES)) {
    const [a, b, more] = PAGE_SPOTS.filter((s) => s.zone === z);
    assert.ok(a && b && !more && Math.hypot(a.x - b.x, a.z - b.z) >= 90, z);
  }
  for (const s of PAGE_SPOTS) assert.ok(zoneAt(s.x, s.z) === s.zone && dryLand(s.x, s.z) && !inSanctuary(s), s.id);
});

test("HW-230: a page is picked up once, pays experience, is saved, and /journal points to the rest", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Reader"),
    s = PAGE_SPOTS[0];
  assert.throws(() => act({ type: "page" }), /no page within reach/);
  at(p, s);
  assert.ok(w.state(a.token, 0, T0).pages.some((x) => x.id === s.id));
  p.combatUntil = T0 + 1;
  assert.throws(() => act({ type: "page" }), /in combat/);
  p.combatUntil = 0;
  assert.match(act({ type: "page" }).message, /To whoever finds this.*\+32 experience/);
  assert.throws(() => act({ type: "page" }), /no page/);
  assert.ok(!w.state(a.token, 0, T0).pages.some((x) => x.id === s.id));
  act({ type: "journal" });
  assert.ok(said(p, /1 of 22 pages/) && said(p, /look to the /));
  assert.deepEqual(reload(w).players.get(p.id).pages, [s.id]);
  const demo = new World({}, { demo: true }),
    d = hero(demo, "Free");
  at(d.p, PAGE_SPOTS.find((x) => x.zone === "shard"));
  assert.throws(() => d.act({ type: "page" }), /no page/);
  assert.equal(d.act({ type: "journal" }) && PAGE_SPOTS.filter((x) => DEMO.zones.includes(x.zone)).length, 4);
});

test("HW-231: three different notices a day, paid on the spot, with extra for all three", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Hunter", 12);
  w.random = () => 0.99;
  assert.throws(() => act({ type: "bounties", op: "take" }), /Find the bounty board/);
  visit(p, "bounties");
  const offer = act({ type: "talk", target: "bounties" }).bounties;
  assert.ok(!offer.taken && new Set(offer.list.map((b) => b.kind)).size === 3);
  act({ type: "bounties", op: "take" });
  assert.throws(() => act({ type: "bounties", op: "take" }), /taken today/);
  const [b] = p.bounties.list;
  fell(w, p, { kind: b.kind, instance: "x" });
  assert.equal(b.progress, 0, "only creatures in the open count");
  for (const o of p.bounties.list) for (let i = 0; i < BOUNTY.required + 1; i++) fell(w, p, { kind: o.kind, zoneId: o.zone });
  assert.equal(p.tally.bounties, 3);
  assert.ok(p.coins >= p.bounties.list.reduce((n, o) => n + o.gold, 0) && said(p, /board is clear/));
  assert.deepEqual(reload(w).players.get(p.id).bounties, p.bounties);
  assert.equal(w.state(a.token, 0, T0).self.bounties.length, 3);
  p.seen = T0 + DAY;
  assert.equal(w.state(a.token, 0, T0 + DAY).self.bounties.length, 0);
  // Every level, every day of a fortnight, in both editions.
  for (const world of [w, new World({}, { demo: true })])
    for (let level = 1; level <= world.levelCap; level++)
      for (let d = 0; d < 14; d++) {
        assert.equal(new Set(notices(world, { level }, T0 + d * DAY).map((n) => n.kind)).size, 3, `level ${level}`);
      }
});

test("HW-232: swift riding is a second lesson, and it's faster", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Rider", 24),
    groom = NPCS.find((n) => n.stable);
  visit(p, groom.id);
  p.coins = 1000;
  assert.throws(() => act({ type: "riding", swift: true }), /Learn to ride first/);
  act({ type: "riding" });
  assert.throws(() => act({ type: "riding", swift: true }), /from level 25/);
  p.level = 25;
  assert.equal(w.state(a.token, 0, T0).self.rideSpeed, RIDING.speed);
  act({ type: "riding", swift: true });
  assert.equal(p.coins, 1000 - RIDING.cost - RIDING.swift.cost);
  assert.throws(() => act({ type: "riding", swift: true }), /already ride/);
  const w2 = reload(w),
    q = w2.players.get(p.id);
  assert.equal(w2.rideSpeed(q), 2);
  w2.enemies = [];
  Object.assign(q, { x: 0, z: 40, mounted: true, input: { x: 0, z: 1 }, inputAt: T0, seen: T0 });
  w2.tick(0.1, T0);
  assert.ok(Math.abs(q.z - 41) < 1e-9);
});

test("HW-233: the deep descent raises any dungeon to the cap and pays a tempered Epic", () => {
  const w = new World({}),
    { p, act } = hero(w, "Delver", 34);
  assert.throws(() => act({ type: "deep" }), /opens at level 35/);
  p.level = 35;
  assert.match(act({ type: "deep" }).message, /is on/);
  for (const d of DUNGEON_LIST.filter((d) => !d.raid)) {
    at(p, d.door);
    assert.match(act({ type: "enter" }).message, /at its deepest/);
    const inst = w.crypts.instances.get(p.instance);
    assert.ok(inst.enemies.every((e) => e.level === (e.boss ? DEEP.boss : DEEP.pack)), d.id);
    assert.ok(inst.boss.maxHp > 3000 && inst.boss.damage > 60, d.id);
    assert.throws(() => act({ type: "deep" }), /Leave the dungeon/);
    w.crypts.leave(p);
  }
  at(p, DUNGEONS["hollow-crypt"].door);
  act({ type: "enter" });
  const inst = w.crypts.instances.get(p.instance);
  at(p, inst.boss);
  inst.boss.contributors.add(p.id);
  inst.boss.hp = 0;
  w.defeat(inst.boss, T0);
  const [item] = w.loot.at(-1).items;
  assert.ok(DUNGEON_LOOT.heartglass.includes(item.template) && item.temper === 1);
  assert.deepEqual([p.tally.deep, p.tally["deep:hollow-crypt"], w.loot.at(-1).coins], [1, 1, 150]);
  // Off again: an ordinary, fresh copy.
  w.crypts.leave(p);
  act({ type: "deep" });
  at(p, DUNGEONS["hollow-crypt"].door);
  act({ type: "enter" });
  assert.equal(w.crypts.instances.get(p.instance).boss.level, 6);
});

test("HW-233: in a group the leader chooses, and it's no place for the lower-levelled", () => {
  const w = new World({}),
    lead = hero(w, "Lead", 35),
    low = hero(w, "Low", 20);
  lead.act({ type: "party", op: "invite", name: "Low" });
  low.act({ type: "party", op: "accept" });
  low.p.level = 35;
  assert.throws(() => low.act({ type: "deep" }), /leader/);
  low.p.level = 20;
  lead.act({ type: "deep" });
  const { door } = DUNGEONS["hollow-crypt"];
  at(low.p, door);
  assert.throws(() => low.act({ type: "enter" }), /opens at level 35/);
  low.p.level = 35;
  low.act({ type: "enter" });
  at(lead.p, door);
  lead.act({ type: "enter" });
  assert.equal(low.p.instance, lead.p.instance);
  assert.ok(w.crypts.instances.get(low.p.instance).deep);
  w.parties.of(lead.p).finder = "harrow-barrow";
  assert.ok(!w.crypts.deepFor(lead.p, DUNGEONS["harrow-barrow"]), "the Finder's dungeon stays as queued");
});

test("HW-234: a war band musters near someone's level, and pays all who break it", () => {
  const w = new World({}),
    { a, p } = hero(w, "Breaker", 12),
    { p: idle } = hero(w, "Idle", 12);
  w.tick(0.05, T0);
  assert.equal(w.warbands.band, null);
  const now = T0 + WARBAND.first + 1;
  p.seen = idle.seen = now;
  w.tick(0.05, now);
  const b = w.warbands.band;
  assert.ok(b && b.enemies.length === WARBAND.size + 1 && said(p, /war band has planted/));
  const { levels } = ZONES[b.zone];
  assert.ok(levels[0] <= 13 && levels[1] >= 7);
  assert.equal(w.state(a.token, 0, now).warband.left, 7);
  assert.ok(!w.save().enemies.some((e) => e.id.startsWith("band-")));
  const gold = p.coins;
  for (const e of [...b.enemies]) {
    at(p, e);
    e.contributors.add(p.id);
    e.hp = 0;
    w.defeat(e, now);
  }
  assert.equal(p.coins, gold + WARBAND.gold(levels[1]));
  assert.deepEqual([p.tally.warbands, idle.tally?.warbands, w.warbands.band], [1, undefined, null]);
  w.tick(0.05, now + 1000);
  assert.ok(!w.enemies.some((e) => e.band && e.hp > 0), "they don't come back");
});

test("HW-234: an unbroken band marches on, but not in the middle of a fight", () => {
  const w = new World({}, { demo: true }),
    { p } = hero(w, "Late", 5);
  w.warbands.muster(p, T0);
  const b = w.warbands.band,
    end = T0 + WARBAND.stay + 1;
  assert.ok(DEMO.zones.includes(b.zone));
  p.seen = end;
  b.enemies[0].threat.set(p.id, 1);
  w.warbands.tick(end, [p]);
  assert.ok(w.warbands.band);
  b.enemies[0].threat.clear();
  w.warbands.tick(end, [p]);
  assert.ok(!w.warbands.band && said(p, /marches on/) && !w.enemies.some((e) => e.band));
});

test("HW-235: gestures reach those close by, by name or to nobody in particular", () => {
  const w = new World({}),
    x = hero(w, "Waver"),
    y = hero(w, "Old Tom"),
    z = hero(w, "Faraway");
  at(z.p, { x: 300, z: 0 });
  x.act({ type: "gesture", id: "wave", name: "old tom" });
  assert.ok(said(y.p, /^Waver waves to you\.$/) && said(x.p, /^Waver waves to Old Tom\.$/) && !z.p.messages.length);
  assert.ok(w.events.some((e) => e.kind === "gesture" && e.clip === GESTURES.wave.clip));
  assert.throws(() => x.act({ type: "gesture", id: "bow" }), /One thing at a time/);
  assert.throws(() => y.act({ type: "gesture", id: "bow", name: "Faraway" }), /close enough/);
  for (const id of [undefined, 4, "constructor", "dig"]) assert.throws(() => y.act({ type: "gesture", id }), /Choose a gesture/);
});

test("HW-236: a finished zone is worth gold, once", () => {
  const w = new World({}),
    { a, p } = hero(w, "Local", 30);
  assert.ok(Object.keys(ZONES).every((z) => ledger(p, z).length === 6 && !zoneDone(p, z)));
  p.explored = ["The Amber Downs"];
  p.shrines = { downs: "x" };
  p.companions = ["barley-pup"];
  p.pages = ["downs-1", "downs-2"];
  p.tally = { "named:downs": 1 };
  for (const b of BESTIARY.filter((b) => b.zone === "downs")) p.tally[`slain:${b.kind}`] = 25;
  assert.deepEqual(ledger(w.state(a.token, 0, T0).self, "downs"), ledger(p, "downs"), "the client sees the same");
  w.settleLedger(p, T0);
  w.settleLedger(p, T0);
  assert.deepEqual([p.coins, p.tally.ledger], [ledgerGold("downs"), 1]);
  assert.deepEqual(reload(w).players.get(p.id).ledger, { downs: true });
});

test("HW-237: the whole pouch goes into the vault, but for a quest's Starleaf", () => {
  const w = new World({}),
    { p, act } = hero(w, "Tidy");
  visit(p, "merchant");
  assert.throws(() => act({ type: "vault", op: "store-all" }), /no herbs/);
  Object.assign(p.materials, { starleaf: 10, amberroot: 7, perch: 3 });
  p.quests.starleaf.status = "active";
  p.vault = { items: [], pouch: { amberroot: 498 } };
  assert.match(act({ type: "vault", op: "store-all" }).message, /Stored 11 /);
  assert.deepEqual([p.materials.starleaf, p.materials.amberroot, p.materials.perch], [4, 5, 0]);
  assert.deepEqual(p.vault.pouch, { amberroot: 500, starleaf: 6, perch: 3 });
});

test("HW-238: the new achievements count what they say", () => {
  const p = { level: 35, tally: { pages: 22, bounties: 15, warbands: 10, deep: 11, ledger: 11 }, swift: true };
  for (const id of ["pages-6", "pages-all", "bounties-15", "warband-1", "warband-10", "deep-1", "deep-all", "ledger-1", "ledger-all", "swift"]) assert.ok(ACHIEVEMENT[id].progress(p) >= ACHIEVEMENT[id].goal, id);
});

test("HW-239: whispers find names with spaces", () => {
  const w = new World({}),
    x = hero(w, "Asker"),
    tom = hero(w, "Tom"),
    tall = hero(w, "Tom Tall");
  x.act({ type: "chat", channel: "whisper", byLine: true, text: "tom tall are you there" });
  assert.ok(tall.p.messages.some((m) => m.text === "are you there") && !tom.p.messages.length);
  assert.throws(() => x.act({ type: "chat", channel: "whisper", byLine: true, text: "nobody hello" }, T0 + 2000), /online adventurer/);
});

test("HW-239: starter creatures belong to the Stillwood, and Elowen's quest wants woodland ones", () => {
  assert.equal(applyLevel({ id: "bramble-1", x: 20, z: -20 }).zoneId, "stillwood");
  const w = new World({}),
    { p } = hero(w, "Warden");
  p.quests.wildgrowth = { status: "active", progress: 0 };
  fell(w, p);
  assert.equal(p.quests.wildgrowth.progress, 0);
  fell(w, p, { zoneId: "stillwood" });
  assert.equal(p.quests.wildgrowth.progress, 1);
});

test("HW-239: eating gets you out of the saddle, and three helpers come when three are called", () => {
  const w = new World({}),
    { p, act } = hero(w, "Hungry", 35);
  p.inventory = [{ id: "b", template: "travelers-bread" }];
  p.mounted = true;
  act({ type: "consume", item: "b" });
  assert.ok(p.eating && !p.mounted && ITEMS["travelers-bread"].food);
  at(p, DUNGEONS.gravelight.door);
  act({ type: "enter" });
  const inst = w.crypts.instances.get(p.instance),
    b = inst.boss;
  at(p, b);
  b.threat.set(p.id, 1);
  b.hp = b.maxHp * 0.4;
  w.crypts.tickBoss(inst, b, [p], T0);
  assert.equal(inst.enemies.filter((e) => e.summoned).length, 3);
});
