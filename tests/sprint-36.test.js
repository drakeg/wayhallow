// Sprint 36: come and find me.
// HW-280 A Place Laid · HW-281 grizzled creatures · HW-282 bonds · HW-283 the weigh-in · HW-284 calling
// HW-285 /today · HW-286 something new from bosses · HW-287 /stuck · HW-288 achievements · HW-289 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { World, DOT_REACH } from "../server/world.js";
import { ITEMS, NPCS, QUESTS, questDay, stats } from "../server/content.js";
import { DUNGEON_LOOT } from "../server/content-world.js";
import { grizzle } from "../server/grizzled.js";
import { GRIZZLED } from "../public/grizzled.js";
import { BOND, mindCompanion } from "../server/bonds.js";
import { BONDS, bondRank, bondText } from "../public/bonds.js";
import { WEIGH_IN, enterWeighIn, settleWeighIn } from "../server/weighin.js";
import { FISH_WEIGHT } from "../public/fishing.js";
import { CALL, STUCK } from "../server/calling.js";
import { todayList } from "../server/today.js";
import { ACHIEVEMENT, ACHIEVEMENTS } from "../public/achievements.js";
import { insideHouse, zoneAt } from "../public/terrain.js";
import { ZONE_CREATURES } from "../public/creatures.js";
import { DUNGEONS } from "../public/dungeon-layout.js";
import { mobStats } from "../server/combat.js";

const T0 = new Date(2027, 0, 5, 12).getTime(),
  DAY = 86400000;
function hero(w, name, level = 1, classId = "warrior", now = T0) {
  const a = w.join({ name, faction: "dawnward", classId }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: now, level, restAt: now });
  p.hp = stats(p).maxHp;
  return { a, p, act: (x, t = now) => ((p.seen = t), w.act(a.token, x, t)) };
}
function world(options = {}) {
  const w = new World({}, options);
  w.weather = () => ({ id: "clear", until: T0 + DAY });
  w.isNight = () => false;
  w.wispRandom = () => 0.999;
  w.combatRandom = () => 0.5;
  return w;
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o, dx = 0) => Object.assign(p, { x: o.x + dx, z: o.z });
const reload = (w) => new World(JSON.parse(JSON.stringify(w.save())));
const npc = (id) => NPCS.find((n) => n.id === id);
const group = (w, ...ps) => {
  const g = { id: "g", leader: ps[0].id, members: new Set(ps.map((p) => p.id)) };
  w.parties.byId.set("g", g);
  for (const p of ps) p.partyId = "g";
  return g;
};
const tick = (w, now, ...ps) => {
  for (const p of ps) p.seen = now;
  w.finderAt = 0;
  w.tick(0.05, now);
};
const foe = (w, p) => Object.assign(w.enemies.find((e) => !e.practice && !e.named), { x: p.x + 2, z: p.z, homeX: p.x + 2, homeZ: p.z, hp: 5000, maxHp: 5000, level: 1 });
const open = { x: 300, z: 300 };

const PLACE = ["tokens", "forge", "rings", "song", "beads", "home"].map((x) => `place-${x}`);

test("HW-280: A Place Laid is six quests, each opened by the last, that can all be done", () => {
  let level = 0;
  PLACE.forEach((id, i) => {
    const q = QUESTS[id],
      giver = npc(q.npc);
    assert.equal(q.requires, i ? PLACE[i - 1] : undefined);
    assert.ok(q.minLevel >= Math.max(20, level) && q.minLevel <= 27);
    level = q.minLevel;
    assert.equal(giver.quest, id);
    assert.ok(!insideHouse(giver.x, giver.z), giver.name);
    for (const n of NPCS) assert.ok(n === giver || (n.name !== giver.name && Math.hypot(n.x - giver.x, n.z - giver.z) > 2), `${giver.name} and ${n.name}`);
    if (q.boss) assert.ok(DUNGEONS[q.boss]);
    if (q.collect) for (const k of q.collect.kinds) assert.ok(Object.values(ZONE_CREATURES).flat().some((c) => c.kind === k), k);
    if (q.deliver) assert.ok(npc(q.deliver.to));
  });
  const w = world(),
    { p, act } = hero(w, "Guest", 25);
  for (const id of PLACE) {
    const q = QUESTS[id];
    at(p, npc(q.npc));
    act({ type: "talk", target: q.npc });
    act({ type: "quest", quest: id, operation: "accept" });
    if (!q.deliver) Object.assign(p.quests[id], { status: "ready", progress: q.required });
    const to = q.deliver?.to ?? q.npc;
    at(p, npc(to));
    act({ type: "talk", target: to });
    act({ type: "quest", quest: id, operation: "complete" });
  }
  assert.equal(ACHIEVEMENT.place.progress(p), ACHIEVEMENT.place.goal);
  assert.ok(!new World({}, { demo: true }).demoQuests.has("place-tokens"));
});

// Well inside its zone: one that lives on a border can come back as one of its neighbour's creatures.
const wild = (w) => w.enemies.find((e) => e.id.startsWith("wild-ember-") && [[40, 0], [-40, 0], [0, 40], [0, -40]].every(([dx, dz]) => zoneAt(e.anchorX + dx, e.anchorZ + dz) === "ember"));
test("HW-281: something beaten may come back grizzled: tougher, worth more, and only until next time", () => {
  const w = world(),
    e = wild(w),
    plain = { name: e.name, maxHp: e.maxHp },
    back = (roll, now) => {
      w.grizzledRandom = () => roll;
      Object.assign(e, { hp: 0, respawnAt: now });
      w.tick(0.05, now);
      assert.equal(e.hp, e.maxHp);
    };
  back(0, T0);
  assert.ok(e.grizzled);
  assert.equal(e.name, `Grizzled ${plain.name}`);
  assert.equal(e.maxHp, Math.round(mobStats(e.level).maxHp * GRIZZLED.hp));
  assert.equal(e.damageScale, GRIZZLED.damage);
  // It's still itself after a restart.
  const again = reload(w).enemies.find((o) => o.id === e.id);
  assert.deepEqual([again.name, again.maxHp, again.hp, again.damageScale], [e.name, e.maxHp, e.hp, e.damageScale]);
  // Better pay, and always something to pick up.
  const { p } = hero(w, "Hunter", e.level);
  at(p, e, 2);
  w.damageEnemy(p, e, 1e6, T0);
  assert.equal(p.tally.grizzled, 1);
  const pile = w.loot.find((l) => l.ownerId === p.id);
  assert.ok(pile.items.length >= 1);
  p.x += 300;
  back(0.99, T0 + 1000);
  assert.ok(!e.grizzled && !e.damageScale);
  assert.equal(e.name.startsWith("Grizzled"), false);
});

test("HW-281: never the named, the starter clearing's creatures or anything below level five", () => {
  const w = world();
  w.grizzledRandom = () => 0;
  for (const e of w.enemies.filter((e) => !e.id.startsWith("wild-"))) assert.ok(!grizzle(w, e).grizzled, e.id);
  const low = w.enemies.find((e) => e.id.startsWith("wild-") && e.level < GRIZZLED.from);
  if (low) assert.ok(!grizzle(w, low).grizzled);
});

test("HW-282: walking out together makes a companion Easy, then Fond, then Devoted, and it brings you things", () => {
  const w = world(),
    { p } = hero(w, "Walker", 25);
  at(p, { x: 300, z: 300 });
  p.companions = ["barley-pup"];
  p.companion = "barley-pup";
  w.petRandom = () => 0.99;
  let now = T0;
  const minute = (step) => {
    now += BOND.minute;
    p.x += step;
    mindCompanion(w, p, now);
  };
  mindCompanion(w, p, now);
  for (let i = 0; i < 5; i++) minute(0);
  assert.equal(p.bonds, undefined, "standing about doesn't count");
  for (let i = 0; i < BONDS[1].at; i++) minute(i % 2 ? 12 : -12);
  assert.equal(p.bonds["barley-pup"], BONDS[1].at);
  assert.ok(said(p, /easy with you/));
  // Now it finds things, one a day.
  w.petRandom = () => 0.05;
  const total = () => Object.values(p.materials).reduce((a, b) => a + b, 0),
    before = total();
  minute(12);
  assert.equal(total(), before + 2);
  minute(-12);
  assert.equal(total(), before + 2, "one a day while it's Easy");
  p.bonds["barley-pup"] = BONDS[3].at - 1;
  minute(12);
  assert.equal(p.tally.devoted, 1);
  assert.equal(p.finds.n, 2);
  assert.ok(p.inventory.length, "the devoted turn up gems");
  // Underground it stays out of the count, and all of it is saved.
  const { bonds } = p;
  p.instance = "x";
  minute(12);
  minute(12);
  p.instance = null;
  assert.deepEqual(p.bonds, bonds);
  assert.deepEqual(reload(w).players.get(p.id).bonds, p.bonds);
  assert.equal(bondRank(0), 0);
  assert.match(bondText(p, "barley-pup"), /Devoted · brings you up to 3 things a day/);
});

test("HW-283: the week's best fish, for its kind, win prizes by mail when the week turns", () => {
  const w = world(),
    [a, b, c, d] = ["Ann", "Bob", "Cay", "Dot"].map((n) => hero(w, n, 20).p),
    land = (p, kind, share, now = T0) => enterWeighIn(w, p, kind, FISH_WEIGHT[kind][1] * share, now);
  land(a, "pike", 0.5);
  land(b, "perch", 0.9);
  land(c, "eel", 0.3);
  land(d, "carp", 0.1);
  land(b, "perch", 0.2);
  assert.ok(said(b, /first place/));
  assert.ok(!said(d, /place in this week/));
  // It carries on after a restart.
  assert.deepEqual(reload(w).weighIn, w.weighIn);
  const { weighIn } = w.act(hero(w, "Eve").a.token, { type: "weighin" }, T0);
  assert.match(weighIn.top[0], /Bob, Stillwater perch at 2\.70 lb \(90%/);
  assert.equal(weighIn.mine, null);
  assert.equal(b.mail, undefined);
  const next = T0 + 7 * DAY;
  settleWeighIn(w, next);
  assert.deepEqual([b, a, c].map((p) => p.mail[0].coins), WEIGH_IN.shares.map((s) => Math.round(WEIGH_IN.gold(20) * s)));
  assert.equal(b.mail[0].item.template, "treasure-map");
  assert.ok(!a.mail[0].item && !d.mail?.length);
  assert.deepEqual([b.tally.weighWon, b.tally.weighPlaced, a.tally.weighWon, a.tally.weighPlaced], [1, 1, undefined, 1]);
  settleWeighIn(w, next + 1000);
  assert.equal(b.mail.length, 1, "once");
  assert.deepEqual(w.weighIn.entries, {});
});

test("HW-284: from a dungeon's door you can call someone in your group, who may say no", () => {
  const w = world(),
    a = hero(w, "Caller", 12),
    b = hero(w, "Called", 12),
    { door } = DUNGEONS["drowned-chapel"],
    ask = (t = T0) => a.act({ type: "call", name: "called" }, t);
  at(a.p, door);
  at(b.p, { x: 300, z: 300 });
  assert.throws(() => ask(), /aren’t in a group/);
  group(w, a.p, b.p);
  assert.throws(() => ask(), /never been to Saltreed Marsh/);
  b.p.explored.push("Saltreed Marsh");
  b.p.ignored = ["caller"];
  assert.throws(() => ask(), /can’t be called/);
  b.p.ignored = [];
  ask();
  assert.deepEqual(w.state(b.a.token, 0, T0).self.calling, { from: "Caller", dungeon: "The Drowned Chapel" });
  b.act({ type: "call", op: "decline" });
  assert.ok(said(a.p, /can’t come just now/));
  assert.equal(b.p.x, 300);
  ask();
  b.p.combatUntil = T0 + 1000;
  assert.throws(() => b.act({ type: "call", op: "accept" }), /Finish the fight/);
  b.p.combatUntil = 0;
  b.p.mounted = true;
  b.act({ type: "call", op: "accept" });
  assert.ok(Math.hypot(b.p.x - door.x, b.p.z - door.z) < 5);
  assert.ok(!b.p.mounted);
  assert.equal(a.p.tally.called, 1);
  // Not again straight away, not from just anywhere, and not once it's lapsed.
  at(b.p, { x: 300, z: 300 });
  assert.throws(() => ask(), /a little while ago/);
  const later = T0 + CALL.rest + 1000;
  b.p.seen = later;
  ask(later);
  assert.throws(() => b.act({ type: "call", op: "accept" }, later + CALL.time), /Nobody is calling/);
  at(a.p, { x: 300, z: 290 });
  assert.throws(() => ask(later), /dungeon’s door/);
});

test("HW-285: /today counts what's done and leaves out what isn't for you yet", () => {
  const w = world(),
    { p, act } = hero(w, "Planner", 12),
    find = (l, name) => l.find((x) => x.name === name);
  p.professions.fishing = 5;
  p.bounties = { day: questDay(T0), list: [{ kind: "x", progress: 8, required: 8, zone: "downs", name: "X" }] };
  p.parcels = { day: questDay(T0), n: 3 };
  p.shrines = { downs: questDay(T0), marsh: "long ago" };
  p.strongboxes = { day: questDay(T0 - DAY), ids: ["hollow-crypt"] };
  const { today: daily, week: weekly } = act({ type: "today" });
  assert.equal(find(daily, "Bounties").have, 1);
  assert.ok(find(daily, "Parcels").done);
  assert.equal(find(daily, "Shrines").have, 1);
  assert.ok(find(daily, "Shrines").goal < 11, "only country you're ready for");
  assert.equal(find(daily, "Strongboxes").have, 0, "yesterday's don't count");
  assert.ok(find(daily, "Daily quests").goal > 0);
  assert.ok(!find(daily, "Orders") && !find(daily, "Garden beds ready"));
  assert.ok(find(weekly, "The weigh-in") && !find(weekly, "The deep descent’s omen"));
  // In the free edition nothing points beyond its borders.
  const free = world({ demo: true }),
    q = hero(free, "Free", 10).p;
  assert.equal(find(todayList(free, q, T0).today, "Shrines").goal, 2);
  assert.equal(find(todayList(free, q, T0).today, "Strongboxes").goal, 2);
});

test("HW-286: a boss gives up something you haven't got while there's anything left", () => {
  const w = world(),
    { p } = hero(w, "Collector", 25),
    list = DUNGEON_LOOT.cinderforge;
  assert.ok(list.length > 1);
  p.inventory = list.slice(2).map((template) => ({ id: randomUUID(), template }));
  p.vault = { items: [{ id: randomUUID(), template: list[0] }], pouch: {} };
  for (const r of [0, 0.5, 0.99]) {
    w.random = () => r;
    assert.equal(w.bossLoot(p, list), list[1]);
  }
  p.inventory.push({ id: randomUUID(), template: list[1] });
  assert.ok(list.includes(w.bossLoot(p, list)));
});

test("HW-287: /stuck gets you to the nearest graveyard or the dungeon's entrance, now and then", () => {
  const w = world(),
    { p, act } = hero(w, "Wedged", 12);
  at(p, { x: 300, z: 300 });
  p.combatUntil = T0 + 1000;
  assert.throws(() => act({ type: "stuck" }), /Finish the fight/);
  p.combatUntil = 0;
  const g = w.graveyardFor(p),
    { hp } = p;
  act({ type: "stuck" });
  assert.ok(Math.hypot(p.x - g.x, p.z - g.z) < 4);
  assert.ok(!insideHouse(p.x, p.z));
  assert.equal(p.hp, hp);
  assert.throws(() => act({ type: "stuck" }, T0 + 1000), /again in/);
  at(p, DUNGEONS["drowned-chapel"].door);
  const later = T0 + STUCK.rest;
  act({ type: "enter" }, later);
  const { instance, x, z } = p;
  p.z -= 40;
  act({ type: "stuck" }, later);
  assert.equal(p.instance, instance);
  assert.ok(Math.hypot(p.x - x, p.z - z) < 4);
});

test("HW-288: seven achievements, four with titles of their own", () => {
  const p = { tally: { grizzled: 25, devoted: 1, weighPlaced: 3, weighWon: 3, called: 5 }, quests: Object.fromEntries(PLACE.map((id) => [id, { status: "complete" }])) },
    ids = ["grizzled-1", "grizzled-25", "devoted", "place", "weigh-place", "weigh-win", "call-5"];
  for (const id of ids) assert.ok(ACHIEVEMENT[id].progress(p) >= ACHIEVEMENT[id].goal, id);
  assert.equal(ids.filter((id) => ACHIEVEMENT[id].title).length, 4);
  const titles = ACHIEVEMENTS.map((a) => a.title).filter(Boolean);
  assert.equal(new Set(titles).size, titles.length);
  assert.equal(titles.length, 41);
  assert.match(readFileSync(new URL("../README.md", import.meta.url), "utf8"), new RegExp(`${ACHIEVEMENTS.length} goals`));
});

test("HW-289: an invitation nobody takes doesn't leave you in a group of one", () => {
  const w = world(),
    a = hero(w, "Host"),
    b = hero(w, "Guest"),
    c = hero(w, "Third");
  a.act({ type: "party", op: "invite", name: "Guest" });
  tick(w, T0 + 1000, a.p, b.p, c.p);
  assert.ok(a.p.partyId, "it waits for an answer");
  assert.ok(!a.p.achievements?.group, "and asking isn't joining");
  tick(w, T0 + 61000, a.p, b.p, c.p);
  assert.equal(a.p.partyId, null);
  c.act({ type: "party", op: "invite", name: "Host" }, T0 + 62000);
  a.act({ type: "party", op: "accept" }, T0 + 62000);
  tick(w, T0 + 63000, a.p, b.p, c.p);
  assert.ok(a.p.achievements.group && c.p.achievements.group);
});

test("HW-289: /ignore covers invitations and trades, too", () => {
  const w = world(),
    a = hero(w, "Pest"),
    b = hero(w, "Peace");
  at(a.p, open);
  at(b.p, open, 1);
  b.p.ignored = ["pest"];
  assert.throws(() => a.act({ type: "party", op: "invite", name: "Peace" }), /isn’t accepting/);
  assert.throws(() => a.act({ type: "trade", op: "request", name: "Peace" }), /isn’t accepting/);
  assert.equal(a.p.partyId ?? null, null);
  b.p.ignored = [];
  a.act({ type: "trade", op: "request", name: "Peace" });
});

test("HW-289: a poison wears off when you leave, rather than keeping you in the fight", () => {
  const w = world(),
    { p } = hero(w, "Poisoner", 12, "warlock"),
    e = foe(w, at(p, open)),
    dot = () => (e.dots = [{ from: p.id, ability: "wither", amount: 5, ticks: 9, every: 1000, nextAt: T0 }]);
  dot();
  w.tickDots(e, T0);
  assert.equal(e.dots.length, 1);
  assert.ok(p.combatUntil > T0);
  for (const leave of [() => (p.instance = "elsewhere"), () => ((p.instance = null), (p.x = e.x + DOT_REACH + 1)), () => (at(p, e), (p.seen = -Infinity))]) {
    leave();
    p.combatUntil = 0;
    dot();
    w.tickDots(e, T0);
    assert.equal(e.dots.length, 0);
    assert.equal(p.combatUntil, 0);
  }
});
